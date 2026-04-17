
"use client";

import { useEffect, useState } from 'react';
import { useAuth } from '@/components/auth/auth-provider';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Building, DollarSign, ListOrdered, Users } from "lucide-react";
import { Skeleton } from '@/components/ui/skeleton';
import { countries as initialCountries, restaurants as initialRestaurants } from '@/lib/data';
import type { Country, Order, Restaurant } from '@/lib/types';
import { RestaurantTable } from './components/restaurant-table';
import { subDays, startOfDay } from 'date-fns';

interface CountryStats {
  revenue: number;
  orders: number;
  restaurantCount: number;
  newCustomers: number; // Will keep this one static as no customer data available
  revenueChange: number;
  ordersChange: number;
}

const calculatePercentageChange = (current: number, previous: number) => {
    if (previous === 0) return current > 0 ? 100 : 0;
    return ((current - previous) / previous) * 100;
}

export default function CountryAdminDashboard() {
  const { user, loading: authLoading } = useAuth();
  const [country, setCountry] = useState<Country | null>(null);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [countryOrders, setCountryOrders] = useState<Order[]>([]);
  const [stats, setStats] = useState<CountryStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user && user.countryId) {
      let allCountries: Country[];
      try {
        const stored = localStorage.getItem('countries');
        allCountries = stored ? JSON.parse(stored) : initialCountries;
      } catch(e) { allCountries = initialCountries; }

      let allRestaurants: Restaurant[];
      try {
        const stored = localStorage.getItem('restaurants');
        allRestaurants = stored ? JSON.parse(stored) : initialRestaurants;
      } catch(e) { allRestaurants = initialRestaurants; }


      const currentCountry = allCountries.find(c => c.id === user.countryId);
      setCountry(currentCountry || null);

      if (currentCountry) {
        const countryRestaurants = allRestaurants.filter(r => r.countryId === currentCountry.id);
        setRestaurants(countryRestaurants);

        const restaurantIds = countryRestaurants.map(r => r.id);
        
        // Use localStorage to get most up-to-date orders
        const allLocalOrders: Order[] = JSON.parse(localStorage.getItem('orders') || '[]').map((o: any) => ({
            ...o,
            createdAt: new Date(o.createdAt),
        }));

        const currentCountryOrders = allLocalOrders.filter((o: any) => restaurantIds.includes(o.restaurantId));
        setCountryOrders(currentCountryOrders);
        
        // Calculate stats for the last 30 days
        const today = startOfDay(new Date());
        const last30DaysStart = subDays(today, 30);
        const prev30DaysStart = subDays(today, 60);

        const last30DaysOrders = currentCountryOrders.filter((o: any) => o.createdAt >= last30DaysStart);
        const prev30DaysOrders = currentCountryOrders.filter((o: any) => o.createdAt >= prev30DaysStart && o.createdAt < last30DaysStart);

        const last30DaysRevenue = last30DaysOrders.reduce((sum: number, order: any) => sum + order.totalAmount, 0);
        const last30DaysOrderCount = last30DaysOrders.length;
        
        const prev30DaysRevenue = prev30DaysOrders.reduce((sum: number, order: any) => sum + order.totalAmount, 0);
        const prev30DaysOrderCount = prev30DaysOrders.length;
        
        setStats({
          revenue: last30DaysRevenue,
          orders: last30DaysOrderCount,
          restaurantCount: countryRestaurants.length,
          newCustomers: 573, // Keep static as in original
          revenueChange: calculatePercentageChange(last30DaysRevenue, prev30DaysRevenue),
          ordersChange: calculatePercentageChange(last30DaysOrderCount, prev30DaysOrderCount),
        });
      }
      setLoading(false);
    } else if (!authLoading) {
        setLoading(false);
    }
  }, [user, authLoading]);

  if (loading || authLoading) {
    return (
      <>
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
      </>
    );
  }

  if (!country || !stats) {
    return <div>Could not load country data for your user.</div>
  }

  return (
      <>
          <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold">{country.name} Dashboard</h1>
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
                      <CardTitle className="text-sm font-medium">Orders (Last 30d)</CardTitle>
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
                      <CardTitle className="text-sm font-medium">New Customers</CardTitle>
                      <Users className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                      <div className="text-2xl font-bold">+{stats.newCustomers}</div>
                      <p className="text-xs text-muted-foreground">+201 since last hour</p>
                  </CardContent>
              </Card>
          </div>
          <div>
              <h2 className="text-2xl font-bold tracking-tight my-4">Restaurant Performance</h2>
              <RestaurantTable restaurants={restaurants} orders={countryOrders} />
          </div>
      </>
  )
}
