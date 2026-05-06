
"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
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
import { DollarSign, ListOrdered, Users, ArrowLeft } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import type { Order, Transaction } from "@/lib/types";
import { format, startOfToday } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { db } from "@/lib/firebase";
import { collection, query, where, getDocs, doc, getDoc } from "firebase/firestore";
import { firebaseToDate } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import Link from "next/link";
import { Button } from "@/components/ui/button";

type TopSellingItem = {
  name: string;
  total: number;
};

function DashboardContent() {
  const { user, loading: authLoading } = useAuth();
  const searchParams = useSearchParams();
  const queryRestaurantId = searchParams.get('restaurantId');
  
  const [todaysRevenue, setTodaysRevenue] = useState(0);
  const [todaysOrdersCount, setTodaysOrdersCount] = useState(0);
  const [avgOrderValue, setAvgOrderValue] = useState(0);
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [topSellingItems, setTopSellingItems] = useState<TopSellingItem[]>([]);
  const [newOrderCount, setNewOrderCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [restaurantName, setRestaurantName] = useState<string>("");
  const { toast } = useToast();

  useEffect(() => {
    const effectiveRestaurantId = (queryRestaurantId && (user?.role === 'CountryAdmin' || user?.role === 'WorldAdmin')) 
      ? queryRestaurantId 
      : user?.restaurantId;

    if (effectiveRestaurantId) {
      const fetchData = async () => {
        setLoading(true);
        try {
          const restaurantId = effectiveRestaurantId;
          const today = startOfToday();

          // Fetch Restaurant Name for the title
          const restoRef = doc(db, "restaurants", restaurantId);
          const restoSnap = await getDoc(restoRef);
          if (restoSnap.exists()) {
            setRestaurantName(restoSnap.data().name);
          }

          // Query for financial stats from 'transactions' collection
          const allTransactionsQuery = query(
            collection(db, 'transactions'), 
            where('restaurantId', '==', restaurantId)
          );
          const transactionsSnapshot = await getDocs(allTransactionsQuery);
          const allTransactions = transactionsSnapshot.docs.map(doc => ({
            ...doc.data(),
            id: doc.id,
            createdAt: firebaseToDate(doc.data().createdAt)
          })) as Transaction[];

          const todaysTransactions = allTransactions.filter(t => t.createdAt >= today);
          
          const revenue = todaysTransactions.reduce((sum, transaction) => sum + transaction.totalAmount, 0);
          const transactionCount = todaysTransactions.length;

          setTodaysRevenue(revenue);
          setTodaysOrdersCount(transactionCount);
          setAvgOrderValue(transactionCount > 0 ? revenue / transactionCount : 0);

          // Query for recent 5 active orders for the restaurant
          const ordersQuery = query(
            collection(db, 'orders'),
            where('restaurantId', '==', restaurantId)
          );
          const ordersSnapshot = await getDocs(ordersQuery);
          const allOrders = ordersSnapshot.docs.map(doc => ({ ...doc.data(), id: doc.id, createdAt: firebaseToDate(doc.data().createdAt) })) as Order[];
          allOrders.sort((a,b) => b.createdAt.getTime() - a.createdAt.getTime());
          const recentFetchedOrders = allOrders.slice(0, 5);
          setRecentOrders(recentFetchedOrders);
          
          // Query for count of 'new' orders
          const newOrdersQuery = query(
            collection(db, 'orders'),
            where('restaurantId', '==', restaurantId),
            where('status', '==', 'new')
          );
          const newOrdersSnapshot = await getDocs(newOrdersQuery);
          setNewOrderCount(newOrdersSnapshot.size);
          

          // Calculate top selling items from today's transactions
          const itemCounts: { [key: string]: number } = {};
          todaysTransactions.forEach(transaction => {
            transaction.items.forEach(item => {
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
          toast({ variant: 'destructive', title: 'Error', description: 'Could not load dashboard data.' });
        } finally {
          setLoading(false);
        }
      };
      fetchData();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [user, authLoading, toast, queryRestaurantId]);
  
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
      <div className="flex flex-col gap-4 mb-6">
        {queryRestaurantId && (
            <Link href="/country-admin/restaurants">
                <Button variant="ghost" size="sm" className="-ml-2">
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back to Restaurants
                </Button>
            </Link>
        )}
        <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold flex items-center gap-2">
                {restaurantName ? `${restaurantName} Dashboard` : "Restaurant Dashboard"}
                {queryRestaurantId && <Badge variant="secondary">Admin View</Badge>}
            </h1>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 md:gap-8 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Today's Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${todaysRevenue.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">Based on {todaysOrdersCount} transactions</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Today's Transactions</CardTitle>
            <ListOrdered className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">+{todaysOrdersCount}</div>
            <p className="text-xs text-muted-foreground">Completed orders today</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average Order Value</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${avgOrderValue.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">Average across today's transactions</p>
          </CardContent>
        </Card>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-7 md:gap-8 mt-8">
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
                <p className="text-muted-foreground text-sm">No recent order activity.</p>
            )}
          </CardContent>
        </Card>
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Top Selling Items</CardTitle>
            <CardDescription>Your most popular items from today's sales.</CardDescription>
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

export default function RestaurantAdminDashboard() {
    return (
        <Suspense fallback={<Skeleton className="h-screen w-full" />}>
            <DashboardContent />
        </Suspense>
    )
}
