
"use client";

import { useEffect, useState } from 'react';
import { useAuth } from '@/components/auth/auth-provider';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from '@/components/ui/skeleton';
import { countries as initialCountries, restaurants as initialRestaurants } from '@/lib/data';
import type { Country, Order, Restaurant } from '@/lib/types';
import { RestaurantTable } from '../components/restaurant-table';
import { Utensils, BaggageClaim } from 'lucide-react';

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
  const [countryOrders, setCountryOrders] = useState<Order[]>([]);
  const [stats, setStats] = useState<OrderTypeStats | null>(null);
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
        
        const allLocalOrders: Order[] = JSON.parse(localStorage.getItem('orders') || '[]').map((o: any) => ({
            ...o,
            createdAt: new Date(o.createdAt),
        }));

        const currentCountryOrders = allLocalOrders.filter((o: any) => restaurantIds.includes(o.restaurantId));
        setCountryOrders(currentCountryOrders);

        const dineInOrders = currentCountryOrders.filter(o => o.orderType === 'dine-in');
        const takeAwayOrders = currentCountryOrders.filter(o => o.orderType === 'take-away');
        setStats({
            dineInCount: dineInOrders.length,
            takeAwayCount: takeAwayOrders.length,
            dineInRevenue: dineInOrders.reduce((sum, o) => sum + o.totalAmount, 0),
            takeAwayRevenue: takeAwayOrders.reduce((sum, o) => sum + o.totalAmount, 0),
        });
      }
      setLoading(false);
    } else if (!authLoading) {
        setLoading(false);
    }
  }, [user, authLoading]);

  const totalOrders = (stats?.dineInCount || 0) + (stats?.takeAwayCount || 0);
  const dineInPercentage = totalOrders > 0 ? ((stats?.dineInCount || 0) / totalOrders) * 100 : 0;
  const takeAwayPercentage = totalOrders > 0 ? ((stats?.takeAwayCount || 0) / totalOrders) * 100 : 0;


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
                        <CardTitle className="text-sm font-medium">Dine-In Orders</CardTitle>
                        <Utensils className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.dineInCount} Orders ({dineInPercentage.toFixed(1)}%)</div>
                        <p className="text-xs text-muted-foreground">
                            ${stats.dineInRevenue.toFixed(2)} in total revenue
                        </p>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Take-Away Orders</CardTitle>
                        <BaggageClaim className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.takeAwayCount} Orders ({takeAwayPercentage.toFixed(1)}%)</div>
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
                  <RestaurantTable restaurants={restaurants} orders={countryOrders} />
              </CardContent>
          </Card>
      </>
  )
}
