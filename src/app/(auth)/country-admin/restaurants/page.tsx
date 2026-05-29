"use client";

import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/components/auth/auth-provider';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from '@/components/ui/skeleton';
import type { Country, Transaction, Restaurant, Order } from '@/lib/types';
import { RestaurantTable } from '../components/restaurant-table';
import { Utensils, BaggageClaim } from 'lucide-react';
import { api } from '@/lib/api';
import { firebaseToDate } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

interface OrderTypeStats {
    dineInCount: number;
    takeAwayCount: number;
    dineInRevenue: number;
    takeAwayRevenue: number;
}

export default function CountryRestaurantsPage() {
  const { user, loading: authLoading } = useAuth();
  const [country, setCountry] = useState<Country | null>(null);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [countryTransactions, setCountryTransactions] = useState<Transaction[]>([]);
  const [countryOrders, setCountryOrders] = useState<Order[]>([]);
  const [stats, setStats] = useState<OrderTypeStats | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchData = useCallback(async () => {
    if (!user?.countryId) {
        if (!authLoading) setLoading(false);
        return;
    }
    setLoading(true);
    try {
      const [allCountries, countryRestaurants, rawTransactions, rawOrders] = await Promise.all([
        api.countries.list(),
        api.restaurants.list({ countryId: user.countryId }),
        api.transactions.list({ countryId: user.countryId }),
        api.orders.list({ countryId: user.countryId }),
      ]);

      const currentCountry = (allCountries as Country[]).find(c => c.id === user.countryId) || null;
      setCountry(currentCountry);
      setRestaurants(countryRestaurants as Restaurant[]);

      const currentCountryTransactions = (rawTransactions as any[]).map(t => ({ ...t, createdAt: firebaseToDate(t.createdAt) })) as Transaction[];
      const currentCountryOrders = (rawOrders as any[]).map(o => ({ ...o, createdAt: firebaseToDate(o.createdAt) })) as Order[];
      setCountryTransactions(currentCountryTransactions);
      setCountryOrders(currentCountryOrders);

      const dineInTransactions = currentCountryTransactions.filter(t => t.orderType === 'dine-in');
      const takeAwayTransactions = currentCountryTransactions.filter(t => t.orderType === 'take-away');
      setStats({
          dineInCount: dineInTransactions.length,
          takeAwayCount: takeAwayTransactions.length,
          dineInRevenue: dineInTransactions.reduce((sum, t) => sum + t.totalAmount, 0),
          takeAwayRevenue: takeAwayTransactions.reduce((sum, t) => sum + t.totalAmount, 0),
      });
    } catch(e) {
      console.error("Error fetching restaurant data: ", e);
      toast({ variant: 'destructive', title: 'Error', description: 'Could not load restaurant data.' });
    } finally {
      setLoading(false);
    }
  }, [user?.countryId, authLoading, toast]);

  useEffect(() => {
      fetchData();
  }, [fetchData]);

  const totalTransactions = (stats?.dineInCount || 0) + (stats?.takeAwayCount || 0);
  const dineInPercentage = totalTransactions > 0 ? ((stats?.dineInCount || 0) / totalTransactions) * 100 : 0;
  const takeAwayPercentage = totalTransactions > 0 ? ((stats?.takeAwayCount || 0) / totalTransactions) * 100 : 0;


  if (loading || authLoading) {
    return (
      <>
        <div className="flex items-center justify-between mb-6">
            <div>
                <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Restaurants</h1>
                <p className="text-muted-foreground">Manage restaurants in your region.</p>
            </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2 mb-8">
            <Card><CardHeader><Skeleton className="h-4 w-32"/></CardHeader><CardContent><Skeleton className="h-6 w-24"/><Skeleton className="h-4 w-48 mt-1"/></CardContent></Card>
            <Card><CardHeader><Skeleton className="h-4 w-32"/></CardHeader><CardContent><Skeleton className="h-6 w-24"/><Skeleton className="h-4 w-48 mt-1"/></CardContent></Card>
        </div>
        <Card>
            <CardHeader>
                <CardTitle>Restaurant Performance</CardTitle>
            </CardHeader>
            <CardContent>
                <Skeleton className="h-48 w-full" />
            </CardContent>
        </Card>
      </>
    );
  }

  if (!country) {
    return <div>Could not load country data for your user.</div>
  }

  return (
      <>
          <div className="flex items-center justify-between mb-6">
              <div>
                  <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Restaurants</h1>
                  <p className="text-muted-foreground">Manage restaurants in {country.name}.</p>
              </div>
          </div>

          {stats && (
            <div className="grid gap-4 md:grid-cols-2 mb-8">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Dine-In Transactions</CardTitle>
                        <Utensils className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.dineInCount} Transactions ({dineInPercentage.toFixed(1)}%)</div>
                        <p className="text-xs text-muted-foreground">
                            ${stats.dineInRevenue.toFixed(2)} in total revenue
                        </p>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Take-Away Transactions</CardTitle>
                        <BaggageClaim className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.takeAwayCount} Transactions ({takeAwayPercentage.toFixed(1)}%)</div>
                        <p className="text-xs text-muted-foreground">
                            ${stats.takeAwayRevenue.toFixed(2)} in total revenue
                        </p>
                    </CardContent>
                </Card>
            </div>
          )}
          
          <Card>
              <CardHeader>
                <CardTitle>All Restaurants</CardTitle>
                <CardDescription>
                    An overview of all restaurant performance in your region.
                </CardDescription>
              </CardHeader>
              <CardContent>
                  <RestaurantTable restaurants={restaurants} transactions={countryTransactions} orders={countryOrders} />
              </CardContent>
          </Card>
      </>
  )
}
