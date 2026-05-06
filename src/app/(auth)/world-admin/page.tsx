
"use client";

import { useEffect, useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Globe, Building, DollarSign, ListOrdered, TrendingUp } from "lucide-react";
import { CountryTable } from "./components/country-table";
import type { Transaction, Country, Restaurant } from "@/lib/types";
import { Skeleton } from "@/components/ui/skeleton";
import { db } from "@/lib/firebase";
import { collection, getDocs } from "firebase/firestore";
import { firebaseToDate } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { format, startOfDay, subDays, startOfWeek, startOfMonth, startOfYear, isSameDay, isSameWeek, isSameMonth, isSameYear, eachDayOfInterval, eachMonthOfInterval, eachYearOfInterval, subMonths, subWeeks } from "date-fns";

interface WorldStats {
  totalRevenue: number;
  totalOrders: number;
  activeCountries: number;
  totalCountries: number;
  activeRestaurants: number;
  totalRestaurants: number;
}

type Timeframe = "daily" | "weekly" | "monthly" | "yearly";

export default function WorldAdminDashboard() {
  const [stats, setStats] = useState<WorldStats | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [timeframe, setTimeframe] = useState<Timeframe>("daily");
  const { toast } = useToast();

  useEffect(() => {
    const fetchData = async () => {
        setLoading(true);
        try {
            const [transactionsSnapshot, countriesSnapshot, restaurantsSnapshot] = await Promise.all([
            getDocs(collection(db, "transactions")),
            getDocs(collection(db, "countries")),
            getDocs(collection(db, "restaurants")),
            ]);

            const allTransactions = transactionsSnapshot.docs.map(doc => ({
                ...doc.data(),
                id: doc.id,
                createdAt: firebaseToDate(doc.data().createdAt)
            })) as Transaction[];
            
            setTransactions(allTransactions);

            const allCountries = countriesSnapshot.docs.map(doc => doc.data()) as Country[];
            const allRestaurants = restaurantsSnapshot.docs.map(doc => doc.data()) as Restaurant[];

            const totalRevenue = allTransactions.reduce(
            (sum, transaction) => sum + transaction.totalAmount,
            0
            );
            const totalOrders = allTransactions.length;
            const activeCountries = allCountries.filter(
            (c) => c.status === "active"
            ).length;
            const activeRestaurants = allRestaurants.filter(
            (r) => r.status === "active"
            ).length;

            setStats({
            totalRevenue,
            totalOrders,
            activeCountries,
            totalCountries: allCountries.length,
            activeRestaurants,
            totalRestaurants: allRestaurants.length,
            });
        } catch (error) {
            console.error("Error fetching world data:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'Could not load dashboard data.' });
        } finally {
            setLoading(false);
        }
    };
    fetchData();
  }, [toast]);

  const chartData = useMemo(() => {
    if (transactions.length === 0) return [];

    const now = new Date();
    let data: { name: string; revenue: number }[] = [];

    if (timeframe === "daily") {
        // Last 7 days
        const days = eachDayOfInterval({
            start: subDays(now, 6),
            end: now
        });
        data = days.map(day => {
            const revenue = transactions
                .filter(t => isSameDay(t.createdAt, day))
                .reduce((sum, t) => sum + t.totalAmount, 0);
            return {
                name: format(day, "MMM dd"),
                revenue: parseFloat(revenue.toFixed(2))
            };
        });
    } else if (timeframe === "weekly") {
        // Last 8 weeks
        for (let i = 7; i >= 0; i--) {
            const weekStart = startOfWeek(subWeeks(now, i));
            const revenue = transactions
                .filter(t => isSameWeek(t.createdAt, weekStart))
                .reduce((sum, t) => sum + t.totalAmount, 0);
            data.push({
                name: `Week of ${format(weekStart, "MMM dd")}`,
                revenue: parseFloat(revenue.toFixed(2))
            });
        }
    } else if (timeframe === "monthly") {
        // Last 12 months
        const months = eachMonthOfInterval({
            start: subMonths(now, 11),
            end: now
        });
        data = months.map(month => {
            const revenue = transactions
                .filter(t => isSameMonth(t.createdAt, month))
                .reduce((sum, t) => sum + t.totalAmount, 0);
            return {
                name: format(month, "MMM yyyy"),
                revenue: parseFloat(revenue.toFixed(2))
            };
        });
    } else if (timeframe === "yearly") {
        // Find unique years in transactions
        const years = Array.from(new Set(transactions.map(t => startOfYear(t.createdAt).getTime())))
            .sort()
            .map(time => new Date(time));
        
        data = years.map(year => {
            const revenue = transactions
                .filter(t => isSameYear(t.createdAt, year))
                .reduce((sum, t) => sum + t.totalAmount, 0);
            return {
                name: format(year, "yyyy"),
                revenue: parseFloat(revenue.toFixed(2))
            };
        });
    }

    return data;
  }, [transactions, timeframe]);

  if (loading || !stats) {
    return (
      <>
        <div className="grid gap-4 md:grid-cols-2 md:gap-8 lg:grid-cols-4">
            <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><Skeleton className="h-4 w-24" /></CardHeader><CardContent><Skeleton className="h-6 w-32" /><Skeleton className="h-4 w-24 mt-2" /></CardContent></Card>
            <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><Skeleton className="h-4 w-24" /></CardHeader><CardContent><Skeleton className="h-6 w-32" /><Skeleton className="h-4 w-24 mt-2" /></CardContent></Card>
            <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><Skeleton className="h-4 w-24" /></CardHeader><CardContent><Skeleton className="h-6 w-32" /><Skeleton className="h-4 w-24 mt-2" /></CardContent></Card>
            <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><Skeleton className="h-4 w-24" /></CardHeader><CardContent><Skeleton className="h-6 w-32" /><Skeleton className="h-4 w-24 mt-2" /></CardContent></Card>
        </div>
        <div className="mt-8 space-y-8">
            <Skeleton className="h-[400px] w-full rounded-xl" />
            <Skeleton className="h-[300px] w-full rounded-xl" />
        </div>
      </>
    );
  }

  return (
    <div className="space-y-8">
      <div className="grid gap-4 md:grid-cols-2 md:gap-8 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ${stats.totalRevenue.toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </div>
            <p className="text-xs text-muted-foreground">
              Across all restaurants
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
            <ListOrdered className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              +{stats.totalOrders.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">From all time</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Active Countries
            </CardTitle>
            <Globe className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.activeCountries}</div>
            <p className="text-xs text-muted-foreground">
              out of {stats.totalCountries} total
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Active Restaurants
            </CardTitle>
            <Building className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats.activeRestaurants}
            </div>
            <p className="text-xs text-muted-foreground">
              out of {stats.totalRestaurants} total
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
                <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5 text-primary" />
                    Revenue Trends
                </CardTitle>
                <CardDescription>Visualize your global revenue performance over time.</CardDescription>
            </div>
            <Tabs value={timeframe} onValueChange={(v) => setTimeframe(v as Timeframe)}>
                <TabsList>
                    <TabsTrigger value="daily">Daily</TabsTrigger>
                    <TabsTrigger value="weekly">Weekly</TabsTrigger>
                    <TabsTrigger value="monthly">Monthly</TabsTrigger>
                    <TabsTrigger value="yearly">Yearly</TabsTrigger>
                </TabsList>
            </Tabs>
        </CardHeader>
        <CardContent className="pt-4">
            <div className="h-[350px] w-full">
                {chartData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                            <XAxis 
                                dataKey="name" 
                                stroke="hsl(var(--muted-foreground))" 
                                fontSize={12} 
                                tickLine={false} 
                                axisLine={false} 
                            />
                            <YAxis 
                                stroke="hsl(var(--muted-foreground))" 
                                fontSize={12} 
                                tickLine={false} 
                                axisLine={false} 
                                tickFormatter={(value) => `$${value}`}
                            />
                            <Tooltip 
                                cursor={{ fill: 'hsl(var(--muted))' }}
                                contentStyle={{ 
                                    backgroundColor: 'hsl(var(--background))', 
                                    border: '1px solid hsl(var(--border))', 
                                    borderRadius: 'var(--radius)' 
                                }}
                                formatter={(value: number) => [`$${value.toLocaleString()}`, "Revenue"]}
                            />
                            <Bar 
                                dataKey="revenue" 
                                fill="hsl(var(--primary))" 
                                radius={[4, 4, 0, 0]} 
                                barSize={40}
                            />
                        </BarChart>
                    </ResponsiveContainer>
                ) : (
                    <div className="flex items-center justify-center h-full text-muted-foreground">
                        No transaction data available for this period.
                    </div>
                )}
            </div>
        </CardContent>
      </Card>

      <div>
        <h2 className="text-2xl font-bold tracking-tight mb-4">
          Country Management
        </h2>
        <CountryTable />
      </div>
    </div>
  );
}
