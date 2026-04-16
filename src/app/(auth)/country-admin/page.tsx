"use client";

import { useEffect, useState } from 'react';
import { useAuth } from '@/components/auth/auth-provider';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Building, DollarSign, ListOrdered, Users } from "lucide-react";
import { Skeleton } from '@/components/ui/skeleton';
import { countries, restaurants as allRestaurants, orders as allOrders } from '@/lib/data';
import type { Country, Restaurant } from '@/lib/types';
import { RestaurantTable } from './components/restaurant-table';

interface CountryStats {
  revenue: number;
  orders: number;
  restaurantCount: number;
  newCustomers: number;
}

export default function CountryAdminDashboard() {
  const { user, loading: authLoading } = useAuth();
  const [country, setCountry] = useState<Country | null>(null);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [stats, setStats] = useState<CountryStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user && user.countryId) {
      const currentCountry = countries.find(c => c.id === user.countryId);
      setCountry(currentCountry || null);

      if (currentCountry) {
        const countryRestaurants = allRestaurants.filter(r => r.countryId === currentCountry.id);
        setRestaurants(countryRestaurants);

        const restaurantIds = countryRestaurants.map(r => r.id);
        const countryOrders = allOrders.filter(o => restaurantIds.includes(o.restaurantId));
        
        const totalRevenue = countryOrders.reduce((sum, order) => sum + order.totalAmount, 0);
        const totalOrders = countryOrders.length;
        
        setStats({
          revenue: totalRevenue,
          orders: totalOrders,
          restaurantCount: countryRestaurants.length,
          newCustomers: 573, // Keep static as in original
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
                      <CardTitle className="text-sm font-medium">Country Revenue</CardTitle>
                      <DollarSign className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                      <div className="text-2xl font-bold">${stats.revenue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                      <p className="text-xs text-muted-foreground">+20.1% from last month</p>
                  </CardContent>
              </Card>
              <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Country Orders</CardTitle>
                      <ListOrdered className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                      <div className="text-2xl font-bold">+{stats.orders}</div>
                      <p className="text-xs text-muted-foreground">+180.1% from last month</p>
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
              <RestaurantTable restaurants={restaurants} orders={allOrders} />
          </div>
      </>
  )
}
