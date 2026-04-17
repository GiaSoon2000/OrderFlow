
"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Globe, Building, DollarSign, ListOrdered } from "lucide-react";
import { CountryTable } from "./components/country-table";
import type { Order, Country, Restaurant, Transaction } from "@/lib/types";
import { Skeleton } from "@/components/ui/skeleton";
import { db } from "@/lib/firebase";
import { collection, getDocs } from "firebase/firestore";
import { firebaseToDate } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

interface WorldStats {
  totalRevenue: number;
  totalOrders: number;
  activeCountries: number;
  totalCountries: number;
  activeRestaurants: number;
  totalRestaurants: number;
}

export default function WorldAdminDashboard() {
  const [stats, setStats] = useState<WorldStats | null>(null);
  const [loading, setLoading] = useState(true);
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

            const allTransactions = transactionsSnapshot.docs.map(doc => doc.data()) as Transaction[];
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

  if (loading || !stats) {
    return (
      <>
        <div className="grid gap-4 md:grid-cols-2 md:gap-8 lg:grid-cols-4">
            <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><Skeleton className="h-4 w-24" /></CardHeader><CardContent><Skeleton className="h-6 w-32" /><Skeleton className="h-4 w-24 mt-2" /></CardContent></Card>
            <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><Skeleton className="h-4 w-24" /></CardHeader><CardContent><Skeleton className="h-6 w-32" /><Skeleton className="h-4 w-24 mt-2" /></CardContent></Card>
            <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><Skeleton className="h-4 w-24" /></CardHeader><CardContent><Skeleton className="h-6 w-32" /><Skeleton className="h-4 w-24 mt-2" /></CardContent></Card>
            <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><Skeleton className="h-4 w-24" /></CardHeader><CardContent><Skeleton className="h-6 w-32" /><Skeleton className="h-4 w-24 mt-2" /></CardContent></Card>
        </div>
        <div className="mt-8">
            <Skeleton className="h-8 w-64 mb-4" />
            <Card>
                <CardContent className="p-6">
                    <Skeleton className="h-40 w-full" />
                </CardContent>
            </Card>
        </div>
      </>
    );
  }

  return (
    <>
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
      <div>
        <h2 className="text-2xl font-bold tracking-tight my-4">
          Country Management
        </h2>
        <CountryTable />
      </div>
    </>
  );
}
