"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { formatDistanceToNow } from "date-fns";
import type { Order, OrderStatus } from "@/lib/types";
import { orders as initialOrders } from "@/lib/data";
import { Bot } from "lucide-react";
import { AiBatcher } from "./ai-batcher";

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
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [isBatcherOpen, setIsBatcherOpen] = useState(false);

  useEffect(() => {
    // Simulate real-time new orders
    const interval = setInterval(() => {
        const newOrder: Order = {
            id: `order-${Date.now()}`,
            restaurantId: 'resto-1',
            tableId: `table-${Math.floor(Math.random() * 3) + 1}`,
            items: [{ name: 'Classic Burger', quantity: 1, price: 12.99, station: 'kitchen' }],
            totalAmount: 12.99,
            status: 'new',
            paymentStatus: 'paid',
            createdAt: new Date(),
        };
        setOrders(prev => [newOrder, ...prev]);
    }, 30000); // Add a new order every 30 seconds

    return () => clearInterval(interval);
  }, []);

  const handleUpdateStatus = (orderId: string, newStatus: OrderStatus) => {
    setOrders((prevOrders) =>
      prevOrders.map((order) =>
        order.id === orderId ? { ...order, status: newStatus } : order
      )
    );
  };
  
  const pendingOrders = orders.filter(order => order.status === 'new' || order.status === 'accepted');

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button onClick={() => setIsBatcherOpen(true)} disabled={pendingOrders.length === 0}>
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
                            <span>{order.tableId.replace('-', ' ')}</span>
                            <Badge variant="outline">{formatDistanceToNow(order.createdAt, { addSuffix: true })}</Badge>
                        </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2">
                        {order.items.map((item, index) => (
                            <div key={index} className="flex justify-between">
                            <span>{item.quantity}x {item.name}</span>
                            </div>
                        ))}
                        <Separator />
                        <div className="flex justify-between font-bold">
                            <span>Total</span>
                            <span>${order.totalAmount.toFixed(2)}</span>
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
      <AiBatcher open={isBatcherOpen} onOpenChange={setIsBatcherOpen} pendingOrders={pendingOrders} />
    </>
  );
}
