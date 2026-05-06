
"use client";

import { useEffect, useState, Suspense } from 'react';
import { useAuth } from '@/components/auth/auth-provider';
import { useSearchParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Building, DollarSign, ListOrdered, Users, ArrowLeft } from "lucide-react";
import { Skeleton } from '@/components/ui/skeleton';
import type { Country, Transaction, Restaurant, Order } from '@/lib/types';
import { RestaurantTable } from './components/restaurant-table';
import { subDays, startOfDay } from 'date-fns';
import { db } from '@/lib/firebase';
import { collection, getDocs, query, where, documentId } from 'firebase/firestore';
import { firebaseToDate } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

interface CountryStats {
  revenue: number;
  orders: number;
  restaurantCount: number;
  totalGuests: number;
  revenueChange: number;
  ordersChange: number;
  guestsChange: number;
}

const calculatePercentageChange = (current: number, previous: number) => {
    if (previous === 0) return current > 0 ? 100 : 0;
    return ((current - previous) / previous) * 100;
}

function CountryDashboardContent() {
  const { user, loading: authLoading } = useAuth();
  const searchParams = useSearchParams();
  const queryCountryId = searchParams.get('countryId');
  
  const [country, setCountry] = useState<Country | null>(null);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [countryTransactions, setCountryTransactions] = useState<Transaction[]>([]);
  const [countryOrders, setCountryOrders] = useState<Order[]>([]);
  const [stats, setStats] = useState<CountryStats | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    const effectiveCountryId = (queryCountryId && user?.role === 'WorldAdmin') 
        ? queryCountryId 
        : user?.countryId;

    if (effectiveCountryId) {
      const fetchData = async () => {
        setLoading(true);
        try {
          // Fetch country
          const countryQuery = query(collection(db, "countries"), where(documentId(), "==", effectiveCountryId));
          const countrySnapshot = await getDocs(countryQuery);
          const currentCountry = countrySnapshot.docs.length > 0 ? { ...countrySnapshot.docs[0].data(), id: countrySnapshot.docs[0].id } as Country : null;
          setCountry(currentCountry);

          if (currentCountry) {
            // Fetch restaurants in the country
            const restaurantsQuery = query(collection(db, "restaurants"), where("countryId", "==", currentCountry.id));
            const restaurantsSnapshot = await getDocs(restaurantsQuery);
            const countryRestaurants = restaurantsSnapshot.docs.map(doc => ({ ...doc.data(), id: doc.id })) as Restaurant[];
            setRestaurants(countryRestaurants);

            const restaurantIds = countryRestaurants.map(r => r.id);
            if (restaurantIds.length === 0) {
              setStats({ revenue: 0, orders: 0, restaurantCount: 0, totalGuests: 0, revenueChange: 0, ordersChange: 0, guestsChange: 0 });
              setCountryTransactions([]);
              setCountryOrders([]);
              setLoading(false);
              return;
            }
            
            // Fetch transactions and orders for those restaurants - using batched 'in' queries
            const transactionPromises = [];
            const orderPromises = [];
            for (let i = 0; i < restaurantIds.length; i += 30) {
                const batchIds = restaurantIds.slice(i, i + 30);
                const transactionsQuery = query(collection(db, "transactions"), where("restaurantId", "in", batchIds));
                transactionPromises.push(getDocs(transactionsQuery));

                const ordersQuery = query(collection(db, "orders"), where("restaurantId", "in", batchIds));
                orderPromises.push(getDocs(ordersQuery));
            }
            
            const [transactionsSnapshots, orderSnapshots] = await Promise.all([
              Promise.all(transactionPromises),
              Promise.all(orderPromises)
            ]);

            const currentCountryTransactions = transactionsSnapshots.flatMap(snapshot => 
                snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id, createdAt: firebaseToDate(doc.data().createdAt) })) as Transaction[]
            );
            setCountryTransactions(currentCountryTransactions);

            const currentCountryOrders = orderSnapshots.flatMap(snapshot => 
              snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id, createdAt: firebaseToDate(doc.data().createdAt) })) as Order[]
            );
            setCountryOrders(currentCountryOrders);
            
            // Calculate stats for the last 30 days
            const today = startOfDay(new Date());
            const last30DaysStart = subDays(today, 30);
            const prev30DaysStart = subDays(today, 60);

            const last30DaysTransactions = currentCountryTransactions.filter(t => t.createdAt >= last30DaysStart);
            const prev30DaysTransactions = currentCountryTransactions.filter(t => t.createdAt >= prev30DaysStart && t.createdAt < last30DaysStart);

            const last30DaysRevenue = last30DaysTransactions.reduce((sum, transaction) => sum + transaction.totalAmount, 0);
            const last30DaysOrderCount = last30DaysTransactions.length;
            const last30DaysGuests = last30DaysTransactions.reduce((sum, transaction) => sum + (transaction.pax || 0), 0);
            
            const prev30DaysRevenue = prev30DaysTransactions.reduce((sum, transaction) => sum + transaction.totalAmount, 0);
            const prev30DaysOrderCount = prev30DaysTransactions.length;
            const prev30DaysGuests = prev30DaysTransactions.reduce((sum, transaction) => sum + (transaction.pax || 0), 0);
            
            setStats({
              revenue: last30DaysRevenue,
              orders: last30DaysOrderCount,
              restaurantCount: countryRestaurants.length,
              totalGuests: last30DaysGuests,
              revenueChange: calculatePercentageChange(last30DaysRevenue, prev30DaysRevenue),
              ordersChange: calculatePercentageChange(last30DaysOrderCount, prev30DaysOrderCount),
              guestsChange: calculatePercentageChange(last30DaysGuests, prev30DaysGuests),
            });
          }
        } catch (error) {
            console.error("Error fetching country dashboard data:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'Could not load dashboard data.' });
        } finally {
            setLoading(false);
        }
      };
      fetchData();
    } else if (!authLoading) {
        setLoading(false);
    }
  }, [user, authLoading, toast, queryCountryId]);

  if (loading || authLoading) {
    return (
      <div className="space-y-8">
        <div className="flex items-center justify-between">
            <Skeleton className="h-8 w-48" />
        </div>
        <div className="grid gap-4 md:grid-cols-2 md:gap-8 lg:grid-cols-4 mt-4">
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
      </div>
    );
  }

  if (!country || !stats) {
    return <div>Could not load country data. Ensure the country ID is correct and you have permissions.</div>
  }

  return (
      <>
          <div className="flex flex-col gap-4 mb-6">
            {queryCountryId && (
                <Link href="/world-admin/countries">
                    <Button variant="ghost" size="sm" className="-ml-2">
                        <ArrowLeft className="mr-2 h-4 w-4" /> Back to Countries
                    </Button>
                </Link>
            )}
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold flex items-center gap-2">
                    {country.name} Dashboard
                    {queryCountryId && <Badge variant="secondary">Admin View</Badge>}
                </h1>
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2 md:gap-8 lg:grid-cols-4">
              <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Revenue (Last 30d)</CardTitle>
                      <DollarSign className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                      <div className="text-2xl font-bold">${stats.revenue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                      <p className="text-xs text-muted-foreground">
                        {stats.revenueChange >= 0 ? '+' : ''}{stats.revenueChange.toFixed(1)}% from previous 30 days
                      </p>
                  </CardContent>
              </Card>
              <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Transactions (Last 30d)</CardTitle>
                      <ListOrdered className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                      <div className="text-2xl font-bold">+{stats.orders}</div>
                      <p className="text-xs text-muted-foreground">
                        {stats.ordersChange >= 0 ? '+' : ''}{stats.ordersChange.toFixed(1)}% from previous 30 days
                      </p>
                  </CardContent>
              </Card>
              <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Restaurants Count</CardTitle>
                      <Building className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                      <div className="text-2xl font-bold">+{stats.restaurantCount}</div>
                      <p className="text-xs text-muted-foreground">in {country.name}</p>
                  </CardContent>
              </Card>
              <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Total Guests (Last 30d)</CardTitle>
                      <Users className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                      <div className="text-2xl font-bold">+{stats.totalGuests}</div>
                      <p className="text-xs text-muted-foreground">
                        {stats.guestsChange >= 0 ? '+' : ''}{stats.guestsChange.toFixed(1)}% from previous 30 days
                      </p>
                  </CardContent>
              </Card>
          </div>
          <div>
              <h2 className="text-2xl font-bold tracking-tight my-4">Restaurant Performance</h2>
              <RestaurantTable restaurants={restaurants} transactions={countryTransactions} orders={countryOrders} />
          </div>
      </>
  )
}

export default function CountryAdminDashboard() {
    return (
        <Suspense fallback={<Skeleton className="h-screen w-full" />}>
            <CountryDashboardContent />
        </Suspense>
    )
}
