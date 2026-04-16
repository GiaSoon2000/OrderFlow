"use client";

import { useEffect, useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/components/auth/auth-provider";
import type { Order } from "@/lib/types";
import { format } from "date-fns";
import { Eye } from "lucide-react";

export function HistoryTable() {
  const { user, loading: authLoading } = useAuth();
  const [completedOrders, setCompletedOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.restaurantId && !authLoading) {
      const allOrders: Order[] = JSON.parse(localStorage.getItem('orders') || '[]').map((o: any) => ({
        ...o,
        createdAt: new Date(o.createdAt),
      }));

      const restaurantOrders = allOrders.filter(
        (o) => o.restaurantId === user.restaurantId && o.status === 'completed'
      );
      
      setCompletedOrders(restaurantOrders.sort((a,b) => b.createdAt.getTime() - a.createdAt.getTime()));
      setLoading(false);
    } else if (!authLoading) {
        setLoading(false);
    }
  }, [user, authLoading]);

  if (loading || authLoading) {
    return <Skeleton className="h-64 w-full" />;
  }
  
  if (completedOrders.length === 0) {
    return <p className="text-muted-foreground text-center">No completed transactions found.</p>;
  }

  return (
    <div className="rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Order ID</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Table</TableHead>
            <TableHead>Items</TableHead>
            <TableHead className="text-right">Amount</TableHead>
            <TableHead className="text-center">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {completedOrders.map((order) => (
            <TableRow key={order.id}>
              <TableCell className="font-medium">#{order.id.slice(-6)}</TableCell>
              <TableCell>{format(order.createdAt, 'Pp')}</TableCell>
              <TableCell>{order.tableId.replace('-', ' ')}</TableCell>
              <TableCell>{order.items.reduce((acc, item) => acc + item.quantity, 0)}</TableCell>
              <TableCell className="text-right">${order.totalAmount.toFixed(2)}</TableCell>
              <TableCell className="text-center">
                 <Dialog>
                    <DialogTrigger asChild>
                        <Button variant="outline" size="sm"><Eye className="mr-2 h-4 w-4" /> View</Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Order #{order.id.slice(-6)}</DialogTitle>
                            <DialogDescription>
                                Details for completed order on {format(order.createdAt, 'PPP, p')}
                            </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4">
                            <div className="text-sm text-muted-foreground grid grid-cols-2 gap-x-4 gap-y-1">
                                <span className="capitalize">Type: {order.orderType}</span>
                                <span>Table: {order.tableId.replace('-', ' ')}</span>
                                <span>Guests: {order.pax}</span>
                            </div>
                            <div className="space-y-2">
                                <h4 className="font-semibold">Items Ordered</h4>
                                <ul className="list-disc pl-5 space-y-1 text-sm max-h-48 overflow-y-auto">
                                    {order.items.map((item, index) => (
                                        <li key={index}>
                                            <span className="font-bold">{item.quantity}x</span> {item.name} - ${(item.price * item.quantity).toFixed(2)}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                             <div className="flex justify-between font-bold text-lg border-t pt-4">
                                <span>Total Paid</span>
                                <span>${order.totalAmount.toFixed(2)}</span>
                            </div>
                        </div>
                    </DialogContent>
                </Dialog>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
