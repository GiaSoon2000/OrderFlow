
"use client";

import * as React from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MoreHorizontal, LayoutDashboard, Pencil } from "lucide-react";
import type { Restaurant, Transaction, Order } from "@/lib/types";
import { useRouter } from "next/navigation";

interface RestaurantWithStats extends Restaurant {
    totalOrders: number;
    totalRevenue: number;
    cancellationRate: number;
}

export function RestaurantTable({ 
    restaurants = [], 
    transactions = [], 
    orders = [] 
}: { 
    restaurants?: Restaurant[], 
    transactions?: Transaction[], 
    orders?: Order[]
}) {
  const router = useRouter();

  const restaurantStats: RestaurantWithStats[] = React.useMemo(() => {
    return (restaurants || []).map(restaurant => {
        const restaurantTransactions = (transactions || []).filter(t => t.restaurantId === restaurant.id);
        const totalRevenue = restaurantTransactions.reduce((sum, transaction) => sum + transaction.totalAmount, 0);
        
        const restaurantOrders = (orders || []).filter(o => o.restaurantId === restaurant.id);
        const totalOrderCount = restaurantOrders.length;
        const cancelledOrderCount = restaurantOrders.filter(o => o.status === 'cancelled').length;
        const cancellationRate = totalOrderCount > 0 ? (cancelledOrderCount / totalOrderCount) * 100 : 0;

        return {
            ...restaurant,
            totalOrders: restaurantTransactions.length,
            totalRevenue,
            cancellationRate,
        }
    });
  }, [restaurants, transactions, orders]);

  const handleViewDashboard = (restaurantId: string) => {
    router.push(`/restaurant-admin?restaurantId=${restaurantId}`);
  }


  return (
    <div className="rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Restaurant Name</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Total Transactions</TableHead>
            <TableHead>Total Revenue</TableHead>
            <TableHead>Cancellation Rate</TableHead>
            <TableHead>
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {restaurantStats.length === 0 && (
            <TableRow>
              <TableCell colSpan={6} className="h-24 text-center">
                No restaurants found.
              </TableCell>
            </TableRow>
          )}
          {restaurantStats.map((restaurant) => (
            <TableRow key={restaurant.id}>
              <TableCell className="font-medium">{restaurant.name}</TableCell>
              <TableCell>
                <Badge variant={restaurant.status === "active" ? "default" : "secondary"}>
                  {restaurant.status}
                </Badge>
              </TableCell>
              <TableCell>{restaurant.totalOrders}</TableCell>
              <TableCell>${restaurant.totalRevenue.toFixed(2)}</TableCell>
              <TableCell>{restaurant.cancellationRate.toFixed(1)}%</TableCell>
              <TableCell>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button aria-haspopup="true" size="icon" variant="ghost">
                      <MoreHorizontal className="h-4 w-4" />
                      <span className="sr-only">Toggle menu</span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuLabel>Actions</DropdownMenuLabel>
                    <DropdownMenuItem onClick={() => handleViewDashboard(restaurant.id)}>
                        <LayoutDashboard className="mr-2 h-4 w-4" /> View Dashboard
                    </DropdownMenuItem>
                    <DropdownMenuItem>
                        <Pencil className="mr-2 h-4 w-4" /> Edit
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
