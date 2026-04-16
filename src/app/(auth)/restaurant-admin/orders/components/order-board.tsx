"use client";

import { useState, useEffect } from "react";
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
import type { Order, OrderStatus } from "@/lib/types";
import { orders as initialOrders, printers as allPrinters } from "@/lib/data";
import { Bot, Eye, Printer as PrinterIcon } from "lucide-react";
import { AiBatcher } from "./ai-batcher";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAuth } from "@/components/auth/auth-provider";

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
  const [isBatcherOpen, setIsBatcherOpen] = useState(false);
  const [isDetailViewOpen, setIsDetailViewOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const { toast } = useToast();
  const restaurantId = user?.restaurantId;

  const loadOrders = () => {
    if (!restaurantId) return;
    try {
        let storedOrders: Order[] = JSON.parse(localStorage.getItem('orders') || '[]').map((o: any) => ({
            ...o,
            createdAt: new Date(o.createdAt),
        }));

        // In a real app, you'd fetch from a DB. Here we merge with initial data for demo purposes.
        const storedOrderIds = new Set(storedOrders.map(o => o.id));
        const missingInitialOrders = initialOrders.filter(o => !storedOrderIds.has(o.id));
        if (missingInitialOrders.length > 0) {
            storedOrders = [...storedOrders, ...missingInitialOrders];
            localStorage.setItem('orders', JSON.stringify(storedOrders));
        }

        setOrders(storedOrders.filter(o => o.restaurantId === restaurantId));
    } catch (e) {
        console.error("Could not sync orders from local storage.", e);
        setOrders(initialOrders.filter(o => o.restaurantId === restaurantId));
    }
  };

  useEffect(() => {
    if (restaurantId) {
      loadOrders();
      window.addEventListener('storage', loadOrders);
      
      const interval = setInterval(() => {
          if (!restaurantId) return;
          // This is just for demo to simulate new orders coming in.
          // In a real-world scenario, you would use WebSockets.
          const allLocalStorageOrders = JSON.parse(localStorage.getItem('orders') || '[]');
          if (!allLocalStorageOrders.find((o: Order) => o.tableId === 'table-simulation' && o.status === 'new' && o.restaurantId === restaurantId)) {
              const newOrder: Order = {
                  id: `order-${Date.now()}`,
                  restaurantId: restaurantId,
                  tableId: 'table-simulation',
                  items: [{ name: 'Classic Burger', quantity: 1, price: 12.99, station: 'kitchen' }],
                  totalAmount: 12.99,
                  status: 'new',
                  paymentStatus: 'paid',
                  createdAt: new Date(),
                  pax: 1,
                  orderType: 'dine-in',
              };

              const currentOrders = JSON.parse(localStorage.getItem('orders') || '[]');
              localStorage.setItem('orders', JSON.stringify([newOrder, ...currentOrders]));
              window.dispatchEvent(new Event('storage'));
          }
      }, 30000);

      return () => {
          window.removeEventListener('storage', loadOrders);
          clearInterval(interval);
      };
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restaurantId]);

  const simulateStationPrinting = (order: Order) => {
    if (!restaurantId) return;
    const stationItems = order.items.reduce((acc, item) => {
        const station = item.station;
        if (!acc[station]) acc[station] = [];
        acc[station].push(`${item.quantity}x ${item.name}`);
        return acc;
    }, {} as Record<string, string[]>);

    Object.entries(stationItems).forEach(([station, items]) => {
        const stationPrinter = allPrinters.find(p => p.restaurantId === restaurantId && p.station === station && p.status === 'online');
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

  const handleUpdateStatus = (orderId: string, newStatus: OrderStatus) => {
    try {
        let allOrders: Order[] = JSON.parse(localStorage.getItem('orders') || '[]').map((o: any) => ({ ...o, createdAt: new Date(o.createdAt) }));
        let orderToPrint: Order | undefined;

        allOrders = allOrders.map(order => {
            if (order.id === orderId) {
                if (newStatus === 'accepted') orderToPrint = order;
                return { ...order, status: newStatus };
            }
            return order;
        });

        localStorage.setItem('orders', JSON.stringify(allOrders));
        window.dispatchEvent(new Event('storage'));
        // loadOrders(); // This is called by the storage event listener

        if (orderToPrint) {
            simulateStationPrinting(orderToPrint);
        }
    } catch (e) {
        console.error("Failed to update status", e);
        toast({ variant: 'destructive', title: "Error updating order status" });
    }
  };

  const handleViewDetails = (order: Order) => {
    setSelectedOrder(order);
    setIsDetailViewOpen(true);
  };

  const handlePrintReceipt = (order: Order) => {
    if (!restaurantId) return;
    const cashierPrinter = allPrinters.find(p => p.restaurantId === restaurantId && p.station === 'cashier' && p.status === 'online');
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

  if (!restaurantId) {
      return <p>Loading orders...</p>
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
                          onClick={() => handleUpdateStatus(order.id, statusMap[status].next!)}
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
