
"use client";

import { useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from "recharts";
import { Badge } from "@/components/ui/badge";
import { DollarSign, ListOrdered, Users } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import type { Order } from "@/lib/types";
import { format, startOfToday } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { db } from "@/lib/firebase";
import { collection, query, where, getDocs, orderBy, limit } from "firebase/firestore";
import { firebaseToDate } from "@/lib/utils";

interface TopSellingItem {
  name: string;
  total: number;
}

export default function RestaurantAdminDashboard() {
  const { user, loading: authLoading } = useAuth();
  const [todaysRevenue, setTodaysRevenue] = useState(0);
  const [todaysOrders, setTodaysOrders] = useState(0);
  const [avgOrderValue, setAvgOrderValue] = useState(0);
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [topSellingItems, setTopSellingItems] = useState<TopSellingItem[]>([]);
  const [newOrderCount, setNewOrderCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.restaurantId) {
      const fetchData = async () => {
        try {
          const ordersQuery = query(
            collection(db, 'orders'), 
            where('restaurantId', '==', user.restaurantId)
          );
          const querySnapshot = await getDocs(ordersQuery);
          const restaurantOrders = querySnapshot.docs.map(doc => ({
            ...doc.data(),
            id: doc.id,
            createdAt: firebaseToDate(doc.data().createdAt)
          })) as Order[];
          
          const today = startOfToday();
          const todaysFilteredOrders = restaurantOrders.filter(o => o.createdAt >= today);
          
          const revenue = todaysFilteredOrders.reduce((sum, order) => sum + order.totalAmount, 0);
          const orderCount = todaysFilteredOrders.length;

          setTodaysRevenue(revenue);
          setTodaysOrders(orderCount);
          setAvgOrderValue(orderCount > 0 ? revenue / orderCount : 0);
          setNewOrderCount(restaurantOrders.filter(o => o.status === 'new').length);

          const recentOrdersQuery = query(
            collection(db, 'orders'),
            where('restaurantId', '==', user.restaurantId),
            orderBy('createdAt', 'desc'),
            limit(5)
          );
          const recentOrdersSnapshot = await getDocs(recentOrdersQuery);
          setRecentOrders(recentOrdersSnapshot.docs.map(doc => ({ ...doc.data(), id: doc.id, createdAt: firebaseToDate(doc.data().createdAt) })) as Order[]);

          const itemCounts: { [key: string]: number } = {};
          todaysFilteredOrders.forEach(order => {
            order.items.forEach(item => {
              itemCounts[item.name] = (itemCounts[item.name] || 0) + item.quantity;
            });
          });

          const topItems = Object.entries(itemCounts)
            .map(([name, total]) => ({ name, total }))
            .sort((a, b) => b.total - a.total)
            .slice(0, 5);

          setTopSellingItems(topItems);
        } catch (error) {
          console.error("Failed to fetch dashboard data:", error);
        } finally {
          setLoading(false);
        }
      };
      fetchData();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [user, authLoading]);
  
  if (loading || authLoading) {
    return (
        <div className="space-y-8">
            <div className="grid gap-4 md:grid-cols-2 md:gap-8 lg:grid-cols-3">
                <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><Skeleton className="h-4 w-24" /></CardHeader><CardContent><Skeleton className="h-6 w-32" /><Skeleton className="h-4 w-24 mt-2" /></CardContent></Card>
                <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><Skeleton className="h-4 w-24" /></CardHeader><CardContent><Skeleton className="h-6 w-32" /><Skeleton className="h-4 w-24 mt-2" /></CardContent></Card>
                <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><Skeleton className="h-4 w-24" /></CardHeader><CardContent><Skeleton className="h-6 w-32" /><Skeleton className="h-4 w-24 mt-2" /></CardContent></Card>
            </div>
             <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-7 md:gap-8">
                <Card className="lg:col-span-4">
                    <CardHeader><Skeleton className="h-6 w-40 mb-2" /><Skeleton className="h-4 w-64" /></CardHeader>
                    <CardContent><Skeleton className="h-48 w-full" /></CardContent>
                </Card>
                <Card className="lg:col-span-3">
                    <CardHeader><Skeleton className="h-6 w-40 mb-2" /><Skeleton className="h-4 w-56" /></CardHeader>
                    <CardContent><Skeleton className="h-48 w-full" /></CardContent>
                </Card>
            </div>
        </div>
    )
  }


  return (
    <>
      <div className="grid gap-4 md:grid-cols-2 md:gap-8 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Today's Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${todaysRevenue.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">Based on {todaysOrders} orders</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Today's Orders</CardTitle>
            <ListOrdered className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">+{todaysOrders}</div>
            <p className="text-xs text-muted-foreground">All orders placed today</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average Order Value</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${avgOrderValue.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">Average across today's orders</p>
          </CardContent>
        </Card>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-7 md:gap-8">
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Recent Orders</CardTitle>
            <CardDescription>You have {newOrderCount} new orders waiting for acceptance.</CardDescription>
          </CardHeader>
          <CardContent>
            {recentOrders.length > 0 ? (
                 <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Order ID</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Date</TableHead>
                            <TableHead className="text-right">Amount</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {recentOrders.map(order => (
                            <TableRow key={order.id}>
                                <TableCell>#{order.id.slice(-6)}</TableCell>
                                <TableCell><Badge variant={order.status === 'new' ? 'default' : 'outline'} className="capitalize">{order.status}</Badge></TableCell>
                                <TableCell>{format(order.createdAt, 'Pp')}</TableCell>
                                <TableCell className="text-right">${order.totalAmount.toFixed(2)}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                 </Table>
            ) : (
                <p className="text-muted-foreground text-sm">No orders found.</p>
            )}
          </CardContent>
        </Card>
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Top Selling Items</CardTitle>
            <CardDescription>Your most popular items for today.</CardDescription>
          </CardHeader>
          <CardContent>
            {topSellingItems.length > 0 ? (
                <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={topSellingItems} layout="vertical" margin={{ left: 10, right: 30 }}>
                        <XAxis type="number" hide />
                        <YAxis dataKey="name" type="category" width={100} tickLine={false} axisLine={false} stroke="hsl(var(--muted-foreground))" fontSize={12} />
                        <Tooltip cursor={{fill: 'hsl(var(--muted))'}} contentStyle={{backgroundColor: 'hsl(var(--background))', border: '1px solid hsl(var(--border))', borderRadius: 'var(--radius)'}}/>
                        <Bar dataKey="total" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                    </BarChart>
                </ResponsiveContainer>
            ) : (
                <div className="flex items-center justify-center h-[250px]">
                    <p className="text-muted-foreground">No sales data for today yet.</p>
                </div>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
