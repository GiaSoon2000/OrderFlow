"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Image from "next/image";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";
import type { Order, OrderStatus, Printer, Transaction, PaymentMethod, QRTable } from "@/lib/types";
import { Bot, Eye, XCircle, Loader2 } from "lucide-react";
import { AiBatcher } from "./ai-batcher";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAuth } from "@/components/auth/auth-provider";
import { db } from "@/lib/firebase";
import { collection, query, where, onSnapshot, updateDoc, doc, getDocs, writeBatch } from "firebase/firestore";
import { firebaseToDate, cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

const statusColumns: OrderStatus[] = ["new", "accepted", "preparing", "ready"];

const statusMap: Record<OrderStatus, { next?: OrderStatus; title: string }> = {
  new: { next: "accepted", title: "New" },
  accepted: { next: "preparing", title: "Accepted" },
  preparing: { next: "ready", title: "Preparing" },
  ready: { title: "Ready for Pickup" },
  completed: { title: "Completed" },
  cancelled: { title: "Cancelled" },
};

const TAX_RATE = 0.10; // 10% tax

export function OrderBoard() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [printers, setPrinters] = useState<Printer[]>([]);
  const [tables, setTables] = useState<QRTable[]>([]);
  const [isBatcherOpen, setIsBatcherOpen] = useState(false);
  const [isDetailViewOpen, setIsDetailViewOpen] = useState(false);
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [ordersForPayment, setOrdersForPayment] = useState<Order[]>([]);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<PaymentMethod>('card');
  const [isCompleting, setIsCompleting] = useState(false);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const restaurantId = user?.restaurantId;

  const tableNameMap = useMemo(() => {
    return tables.reduce((acc, table) => {
        acc[table.id] = table.tableName;
        return acc;
    }, {} as Record<string, string>);
  }, [tables]);

  const getTableName = useCallback((tableId: string) => {
      return tableNameMap[tableId] || tableId.replace('-', ' ');
  }, [tableNameMap]);


  const fetchPrinters = useCallback(async () => {
    if (!restaurantId) return;
    try {
        const printerQuery = query(collection(db, "printers"), where("restaurantId", "==", restaurantId));
        const querySnapshot = await getDocs(printerQuery);
        setPrinters(querySnapshot.docs.map(doc => ({...doc.data(), id: doc.id})) as Printer[]);
    } catch (error) {
        console.error("Error fetching printers:", error);
        toast({ variant: 'destructive', title: 'Error', description: 'Could not load printer configurations.' });
    }
  }, [restaurantId, toast]);

  const fetchTables = useCallback(async () => {
    if (!restaurantId) return;
    try {
        const tableQuery = query(collection(db, "qrTables"), where("restaurantId", "==", restaurantId));
        const querySnapshot = await getDocs(tableQuery);
        setTables(querySnapshot.docs.map(doc => ({...doc.data(), id: doc.id})) as QRTable[]);
    } catch (error) {
        console.error("Error fetching tables:", error);
        toast({ variant: 'destructive', title: 'Error', description: 'Could not load table data.' });
    }
  }, [restaurantId, toast]);


  useEffect(() => {
    if (!restaurantId) {
        setLoading(false);
        return;
    };

    setLoading(true);
    fetchPrinters();
    fetchTables();

    const q = query(
        collection(db, "orders"), 
        where("restaurantId", "==", restaurantId),
        where("status", "in", ["new", "accepted", "preparing", "ready"])
    );
    
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const fetchedOrders = querySnapshot.docs.map(doc => ({
        ...doc.data(),
        id: doc.id,
        createdAt: firebaseToDate(doc.data().createdAt),
      })) as Order[];
      setOrders(fetchedOrders);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching real-time orders:", error);
      toast({ variant: 'destructive', title: 'Error', description: 'Could not load live orders.' });
      setLoading(false);
    });

    return () => unsubscribe();
  }, [restaurantId, toast, fetchPrinters, fetchTables]);

  const simulateStationPrinting = (order: Order) => {
    if (!restaurantId) return;
    const stationItems = order.items.reduce((acc, item) => {
        const station = item.station;
        if (!acc[station]) acc[station] = [];
        acc[station].push(`${item.quantity}x ${item.name}`);
        return acc;
    }, {} as Record<string, string[]>);

    Object.entries(stationItems).forEach(([station, items]) => {
        const stationPrinter = printers.find(p => p.station === station && p.status === 'online');
        if (stationPrinter) {
            toast({
                title: `Printing to ${stationPrinter.name} (${station})`,
                description: `Order #${order.id.slice(-6)}: ${items.join(', ')}`
            })
        } else {
             toast({
                variant: 'destructive',
                title: `No Online Printer for ${station} station!`,
                description: `Could not print items for order #${order.id.slice(-6)}.`
            })
        }
    });
  };

  const handleUpdateStatus = async (order: Order, newStatus: OrderStatus) => {
    try {
        const orderRef = doc(db, 'orders', order.id);
        await updateDoc(orderRef, { status: newStatus });
        
        if (newStatus === 'accepted') {
            simulateStationPrinting(order);
        }
    } catch (e) {
        console.error("Failed to update status", e);
        toast({ variant: 'destructive', title: "Error", description: "Could not update order status." });
    }
  };

  const handleViewDetails = (order: Order) => {
    setSelectedOrder(order);
    setIsDetailViewOpen(true);
  };
  
  const handleInitiatePayment = (order: Order) => {
    const activeOrdersForTable = orders.filter(
        o => o.tableId === order.tableId && ["new", "accepted", "preparing", "ready"].includes(o.status)
    );

    const allOrdersReady = activeOrdersForTable.every(o => o.status === 'ready');

    if (!allOrdersReady) {
        toast({
            variant: 'destructive',
            title: 'Not all orders are ready',
            description: "There are other orders for this table that are not yet 'Ready for Pickup'. Please prepare all items before collecting payment."
        });
        return;
    }

    setOrdersForPayment(activeOrdersForTable);
    setIsPaymentOpen(true);
  }

  const handleCompleteTransaction = async () => {
    if (ordersForPayment.length === 0 || isCompleting) return;

    setIsCompleting(true);
    try {
        const combinedItems = ordersForPayment.flatMap(o => o.items);
        const subTotal = ordersForPayment.reduce((sum, o) => sum + o.totalAmount, 0);
        const taxAmount = subTotal * TAX_RATE;
        const grandTotal = subTotal + taxAmount;
        
        const firstOrder = ordersForPayment.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())[0];
        
        const transactionPayload: Omit<Transaction, 'id'> = {
            orderId: firstOrder.id,
            restaurantId: firstOrder.restaurantId,
            tableId: firstOrder.tableId,
            items: combinedItems,
            totalAmount: grandTotal,
            createdAt: new Date(), // Transaction time is now
            pax: firstOrder.pax,
            orderType: firstOrder.orderType,
            paymentMethod: selectedPaymentMethod,
        };
        
        const batch = writeBatch(db);
        
        const transactionRef = doc(collection(db, 'transactions'));
        batch.set(transactionRef, transactionPayload);
        
        ordersForPayment.forEach(o => {
            const orderRef = doc(db, 'orders', o.id);
            batch.update(orderRef, { status: 'completed' });
        });
        
        await batch.commit();

        toast({
            title: 'Transaction Complete',
            description: `Payment of $${grandTotal.toFixed(2)} recorded for ${getTableName(firstOrder.tableId)}.`
        });
        
        setIsPaymentOpen(false);
        // We delay clearing the data to ensure the Dialog finishes closing
        setTimeout(() => setOrdersForPayment([]), 300);

    } catch (e) {
        console.error("Failed to complete transaction", e);
        toast({ variant: 'destructive', title: "Error", description: "Could not save transaction." });
    } finally {
        setIsCompleting(false);
    }
  };

  const pendingOrders = orders.filter(
    (order) => order.status === "new" || order.status === "accepted"
  );

  const subTotalForPayment = ordersForPayment.reduce((sum, o) => sum + o.totalAmount, 0);
  const taxAmountForPayment = subTotalForPayment * TAX_RATE;
  const totalForPayment = subTotalForPayment + taxAmountForPayment;
  const tableNameForPayment = ordersForPayment.length > 0 ? getTableName(ordersForPayment[0].tableId) : '';

  if (loading) {
      return (
        <div className="flex-1 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-start">
            {statusColumns.map(status => (
                <div key={status} className="flex flex-col gap-4">
                    <h2 className="font-bold text-xl">{statusMap[status].title}</h2>
                    <div className="space-y-4">
                        <Skeleton className="h-40 w-full" />
                        <Skeleton className="h-40 w-full" />
                    </div>
                </div>
            ))}
        </div>
      )
  }

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button
          onClick={() => setIsBatcherOpen(true)}
          disabled={pendingOrders.length === 0}
        >
          <Bot className="mr-2 h-4 w-4" />
          AI Batch Orders ({pendingOrders.length})
        </Button>
      </div>
      <div className="flex-1 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-start">
        {statusColumns.map((status) => (
          <div key={status} className="flex flex-col gap-4">
            <h2 className="font-bold text-xl">{statusMap[status].title}</h2>
            <div className="space-y-4">
              {orders
                .filter((order) => order.status === status)
                .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
                .map((order) => (
                  <Card key={order.id}>
                    <CardHeader>
                      <CardTitle className="flex justify-between items-center">
                        <span>{getTableName(order.tableId)}</span>
                        <Badge variant="outline">
                          {formatDistanceToNow(order.createdAt, {
                            addSuffix: true,
                          })}
                        </Badge>
                      </CardTitle>
                      <CardDescription>
                        Order #{order.id.slice(-6)}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2">
                       <div className="text-sm text-muted-foreground">
                            {order.items.reduce((acc, item) => acc + item.quantity, 0)} items for ${order.totalAmount.toFixed(2)}
                        </div>
                      <Separator />
                      <div className="flex gap-2 pt-1">
                        <Button size="sm" variant="outline" className="w-full" onClick={() => handleViewDetails(order)}>
                            <Eye className="mr-2 h-4 w-4" /> Details
                        </Button>
                      </div>
                      <div className="flex w-full items-center gap-2 mt-2">
                        {order.status === 'new' && (
                            <Button
                                variant="destructive"
                                className="w-full"
                                onClick={() => handleUpdateStatus(order, 'cancelled')}
                            >
                                <XCircle className="mr-2 h-4 w-4" />
                                Reject
                            </Button>
                        )}
                        {statusMap[status].title === "Ready for Pickup" ? (
                            <Button
                                className="w-full"
                                onClick={() => handleInitiatePayment(order)}
                            >
                                Collect Payment
                            </Button>
                        ) : statusMap[status].next && (
                            <Button
                                className="w-full"
                                onClick={() => handleUpdateStatus(order, statusMap[status].next!)}
                            >
                                {order.status === 'new' ? 'Accept' : `Mark as ${statusMap[statusMap[status].next!].title}`}
                            </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
            </div>
          </div>
        ))}
      </div>

      <AiBatcher
        open={isBatcherOpen}
        onOpenChange={setIsBatcherOpen}
        pendingOrders={pendingOrders}
      />

      <Dialog open={isDetailViewOpen} onOpenChange={setIsDetailViewOpen}>
        <DialogContent>
            <DialogHeader>
                <DialogTitle>Order Details</DialogTitle>
                <DialogDescription>
                    Order #{selectedOrder?.id.slice(-6)} for {getTableName(selectedOrder?.tableId || '')}
                </DialogDescription>
            </DialogHeader>
            {selectedOrder && (
                <div className="space-y-4">
                     <div className="text-sm text-muted-foreground grid grid-cols-2 gap-x-4 gap-y-1">
                        <span>Placed {formatDistanceToNow(selectedOrder.createdAt, { addSuffix: true })}</span>
                        <span className="capitalize">Type: {selectedOrder.orderType}</span>
                        <span>Table: {getTableName(selectedOrder.tableId)}</span>
                        <span>Guests: {selectedOrder.pax}</span>
                    </div>
                    <Separator />
                    <div className="space-y-2">
                        <h4 className="font-semibold">Items</h4>
                        <ScrollArea className="h-32">
                          <ul className="list-disc pl-5 space-y-1 text-sm">
                              {selectedOrder.items.map((item, index) => (
                                  <li key={index}>
                                      <span className="font-bold">{item.quantity}x</span> {item.name} ({item.station}) - ${(item.price * item.quantity).toFixed(2)}
                                  </li>
                              ))}
                          </ul>
                        </ScrollArea>
                    </div>
                    <Separator />
                    <div className="flex justify-between font-bold text-lg">
                        <span>Total</span>
                        <span>${selectedOrder.totalAmount.toFixed(2)}</span>
                    </div>
                </div>
            )}
        </DialogContent>
      </Dialog>

      <Dialog open={isPaymentOpen} onOpenChange={setIsPaymentOpen}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Collect Payment for {tableNameForPayment}</DialogTitle>
                    <DialogDescription>Review the receipt and select a payment method.</DialogDescription>
                </DialogHeader>
                {ordersForPayment.length > 0 ? (
                <div className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>Receipt</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2 text-sm">
                           <ScrollArea className="h-32 pr-4">
                                {ordersForPayment.flatMap(o => o.items).map((item, index) => (
                                    <div key={index} className="flex justify-between">
                                        <span>{item.quantity}x {item.name}</span>
                                        <span>${(item.quantity * item.price).toFixed(2)}</span>
                                    </div>
                                ))}
                           </ScrollArea>
                            <Separator />
                            <div className="flex justify-between">
                                <span>Subtotal</span>
                                <span>${subTotalForPayment.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span>Tax ({(TAX_RATE * 100).toFixed(0)}%)</span>
                                <span>${taxAmountForPayment.toFixed(2)}</span>
                            </div>
                            <Separator />
                            <div className="flex justify-between font-bold text-base">
                                <span>Total</span>
                                <span>${totalForPayment.toFixed(2)}</span>
                            </div>
                        </CardContent>
                    </Card>
                    
                    <div className="space-y-2">
                        <Label>Payment Method</Label>
                        <RadioGroup value={selectedPaymentMethod} onValueChange={(v: PaymentMethod) => setSelectedPaymentMethod(v)} className="flex gap-4">
                            <Label 
                                htmlFor="card" 
                                className={cn(
                                    "flex items-center gap-2 border rounded-md p-2 cursor-pointer flex-1 justify-center transition-colors hover:bg-muted",
                                    selectedPaymentMethod === 'card' && "bg-primary text-primary-foreground hover:bg-primary/90"
                                )}>
                                <RadioGroupItem value="card" id="card" className="sr-only" /> Card
                            </Label>
                             <Label 
                                htmlFor="cash" 
                                className={cn(
                                    "flex items-center gap-2 border rounded-md p-2 cursor-pointer flex-1 justify-center transition-colors hover:bg-muted",
                                    selectedPaymentMethod === 'cash' && "bg-primary text-primary-foreground hover:bg-primary/90"
                                )}>
                                <RadioGroupItem value="cash" id="cash" className="sr-only" /> Cash
                            </Label>
                             <Label 
                                htmlFor="e-wallet" 
                                className={cn(
                                    "flex items-center gap-2 border rounded-md p-2 cursor-pointer flex-1 justify-center transition-colors hover:bg-muted",
                                    selectedPaymentMethod === 'e-wallet' && "bg-primary text-primary-foreground hover:bg-primary/90"
                                )}>
                                <RadioGroupItem value="e-wallet" id="e-wallet" className="sr-only" /> E-Wallet
                            </Label>
                        </RadioGroup>
                    </div>

                    {selectedPaymentMethod === 'e-wallet' && (
                        <div className="flex flex-col items-center gap-2 p-4 border rounded-lg">
                            <p className="text-sm text-muted-foreground">Scan QR Code to Pay</p>
                            <Image 
                                src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=upi://pay?pa=merchant@upi&am=${totalForPayment.toFixed(2)}`}
                                alt="Payment QR Code"
                                width={150}
                                height={150}
                            />
                        </div>
                    )}
                </div>
                ) : <div className="p-8 text-center"><Loader2 className="animate-spin h-8 w-8 mx-auto" /></div>}
                <DialogFooter>
                    <Button variant="outline" onClick={() => setIsPaymentOpen(false)}>Cancel</Button>
                    <Button onClick={handleCompleteTransaction} disabled={isCompleting || ordersForPayment.length === 0}>
                        {isCompleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Complete Transaction
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    </>
  );
}
