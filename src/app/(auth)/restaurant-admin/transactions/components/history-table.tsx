
"use client";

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
import type { Transaction } from "@/lib/types";
import { format } from "date-fns";
import { Eye } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function HistoryTable({ transactions }: { transactions: Transaction[] }) {
  if (transactions.length === 0) {
    return <p className="text-muted-foreground text-center py-10">No completed transactions found for the selected period.</p>;
  }

  return (
    <div className="rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Order ID</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Table</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Payment</TableHead>
            <TableHead>Guests</TableHead>
            <TableHead>Items</TableHead>
            <TableHead className="text-right">Amount</TableHead>
            <TableHead className="text-center">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {transactions.map((transaction) => (
            <TableRow key={transaction.id}>
              <TableCell className="font-medium">#{transaction.orderId.slice(-6)}</TableCell>
              <TableCell>{format(transaction.createdAt, 'Pp')}</TableCell>
              <TableCell>{transaction.tableId.replace('-', ' ')}</TableCell>
              <TableCell><Badge variant="outline" className="capitalize">{transaction.orderType}</Badge></TableCell>
              <TableCell><Badge variant="secondary" className="capitalize">{transaction.paymentMethod}</Badge></TableCell>
              <TableCell className="text-center">{transaction.pax}</TableCell>
              <TableCell className="text-center">{transaction.items.reduce((acc, item) => acc + item.quantity, 0)}</TableCell>
              <TableCell className="text-right">${transaction.totalAmount.toFixed(2)}</TableCell>
              <TableCell className="text-center">
                 <Dialog>
                    <DialogTrigger asChild>
                        <Button variant="outline" size="sm"><Eye className="mr-2 h-4 w-4" /> View</Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Order #{transaction.orderId.slice(-6)}</DialogTitle>
                            <DialogDescription>
                                Details for completed order on {format(transaction.createdAt, 'PPP, p')}
                            </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4">
                            <div className="text-sm text-muted-foreground grid grid-cols-2 gap-x-4 gap-y-1">
                                <span className="capitalize">Type: {transaction.orderType}</span>
                                <span>Table: {transaction.tableId.replace('-', ' ')}</span>
                                <span>Guests: {transaction.pax}</span>
                                <span className="capitalize">Payment: {transaction.paymentMethod}</span>
                            </div>
                            <div className="space-y-2">
                                <h4 className="font-semibold">Items Ordered</h4>
                                <ul className="list-disc pl-5 space-y-1 text-sm max-h-48 overflow-y-auto">
                                    {transaction.items.map((item, index) => (
                                        <li key={index}>
                                            <span className="font-bold">{item.quantity}x</span> {item.name} - ${(item.price * item.quantity).toFixed(2)}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                             <div className="flex justify-between font-bold text-lg border-t pt-4">
                                <span>Total Paid</span>
                                <span>${transaction.totalAmount.toFixed(2)}</span>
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
