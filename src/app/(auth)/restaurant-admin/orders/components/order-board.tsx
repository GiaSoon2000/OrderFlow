
"use client";

import { useState, useEffect, useCallback } from "react";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";
import type { Order, OrderStatus, Printer, Transaction } from "@/lib/types";
import { Bot, Eye, Printer as PrinterIcon } from "lucide-react";
import { AiBatcher } from "./ai-batcher";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAuth } from "@/components/auth/auth-provider";
import { db } from "@/lib/firebase";
import { collection, query, where, onSnapshot, updateDoc, doc, getDocs, addDoc } from "firebase/firestore";
import { firebaseToDate } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

const statusColumns: OrderStatus[] = ["new", "accepted", "preparing", "ready"];

const statusMap: Record<OrderStatus, { next?: OrderStatus; title: string }> = {
  new: { next: "accepted", title: "New" },
  accepted: { next: "preparing", title: "Accepted" },
  preparing: { next: "ready", title: "Preparing" },
  ready: { next: "completed", title: "Ready for Pickup" },
  completed: { title: "Completed" },
  cancelled: { title: "Cancelled" },
};

export function OrderBoard() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [printers, setPrinters] = useState<Printer[]>([]);
  const [isBatcherOpen, setIsBatcherOpen] = useState(false);
  const [isDetailViewOpen, setIsDetailViewOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const restaurantId = user?.restaurantId;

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

  useEffect(() => {
    if (!restaurantId) return;

    setLoading(true);
    fetchPrinters();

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
  }, [restaurantId, toast, fetchPrinters]);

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

        if (newStatus === 'completed') {
            const transactionPayload: Omit<Transaction, 'id'> = {
                orderId: order.id,
                restaurantId: order.restaurantId,
                tableId: order.tableId,
                items: order.items,
                totalAmount: order.totalAmount,
                createdAt: order.createdAt,
                pax: order.pax,
                orderType: order.orderType,
            }
            await addDoc(collection(db, 'transactions'), transactionPayload);
            toast({ title: 'Order Completed', description: `Order #${order.id.slice(-6)} moved to transactions.` });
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

  const handlePrintReceipt = (order: Order) => {
    if (!restaurantId) return;
    const cashierPrinter = printers.find(p => p.station === 'cashier' && p.status === 'online');
    if (cashierPrinter) {
        const receiptContent = `Order: #${order.id.slice(-6)}
Table: ${order.tableId.replace('-', ' ')} (${order.pax} pax)
Type: ${order.orderType}
Time: ${order.createdAt.toLocaleTimeString()}
--------------------------------
${order.items.map(i => `${i.quantity}x ${i.name}`.padEnd(20) + `$${(i.quantity * i.price).toFixed(2)}`).join('\n')}
--------------------------------
Total: $${order.totalAmount.toFixed(2)}`;

        toast({
            title: `Printing Receipt to ${cashierPrinter.name}`,
            description: (
                <pre className="mt-2 w-[340px] rounded-md bg-slate-950 p-4">
                    <code className="text-white text-xs whitespace-pre-wrap">
                        {receiptContent}
                    </code>
                </pre>
            )
        })
    } else {
        toast({
            variant: 'destructive',
            title: 'No Cashier Printer Online',
            description: 'Please configure and connect a cashier printer.'
        })
    }
  };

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

  const pendingOrders = orders.filter(
    (order) => order.status === "new" || order.status === "accepted"
  );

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
                        <span>{order.tableId.replace("-", " ")}</span>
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
                        <Button size="sm" variant="outline" className="w-full" onClick={() => handlePrintReceipt(order)}>
                            <PrinterIcon className="mr-2 h-4 w-4" /> Receipt
                        </Button>
                      </div>
                      {statusMap[status].next && (
                        <Button
                          className="w-full mt-2"
                          onClick={() => handleUpdateStatus(order, statusMap[status].next!)}
                        >
                          Mark as {statusMap[statusMap[status].next!].title}
                        </Button>
                      )}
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
                    Order #{selectedOrder?.id.slice(-6)} for {selectedOrder?.tableId.replace('-', ' ')}
                </DialogDescription>
            </DialogHeader>
            {selectedOrder && (
                <div className="space-y-4">
                     <div className="text-sm text-muted-foreground grid grid-cols-2 gap-x-4 gap-y-1">
                        <span>Placed {formatDistanceToNow(selectedOrder.createdAt, { addSuffix: true })}</span>
                        <span className="capitalize">Type: {selectedOrder.orderType}</span>
                        <span>Table: {selectedOrder.tableId.replace('-', ' ')}</span>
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
    </>
  );
}
