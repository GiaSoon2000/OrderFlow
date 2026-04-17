
"use client";

import { useEffect, useState } from 'react';
import { useAuth } from '@/components/auth/auth-provider';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from '@/components/ui/skeleton';
import { users as initialUsers, restaurants as initialRestaurants } from '@/lib/data';
import type { User, Restaurant } from '@/lib/types';
import { AdminUserTable } from './components/admin-user-table';

export default function CountryAdminsPage() {
  const { user, loading: authLoading } = useAuth();
  const [admins, setAdmins] = useState<User[]>([]);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user && user.countryId) {
      let allRestaurants: Restaurant[];
      try {
        const stored = localStorage.getItem('restaurants');
        allRestaurants = stored ? JSON.parse(stored) : initialRestaurants;
      } catch(e) { allRestaurants = initialRestaurants; }
      
      const countryRestaurants = allRestaurants.filter(r => r.countryId === user.countryId);
      setRestaurants(countryRestaurants);
      const restaurantIds = countryRestaurants.map(r => r.id);

      let allUsers: User[];
      try {
        const storedUsers = localStorage.getItem('users');
        if (storedUsers) {
            allUsers = JSON.parse(storedUsers);
        } else {
            allUsers = initialUsers;
            localStorage.setItem('users', JSON.stringify(initialUsers));
        }
      } catch (e) {
          console.error("Failed to load users", e);
          allUsers = initialUsers;
      }

      const countryAdmins = allUsers.filter(u => u.role === 'RestaurantAdmin' && u.restaurantId && restaurantIds.includes(u.restaurantId));
      setAdmins(countryAdmins);

      setLoading(false);
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [user, authLoading]);
  
  if (loading || authLoading) {
    return (
        <>
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Administrators</h1>
                    <p className="text-muted-foreground">Manage restaurant administrators in your region.</p>
                </div>
            </div>
            <Card>
                <CardHeader>
                    <Skeleton className="h-6 w-48" />
                </CardHeader>
                <CardContent>
                    <Skeleton className="h-48 w-full" />
                </CardContent>
            </Card>
        </>
    )
  }

  return (
    <>
        <div className="flex items-center justify-between mb-6">
            <div>
                <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Administrators</h1>
                <p className="text-muted-foreground">Manage restaurant administrators in your region.</p>
            </div>
        </div>
        <Card>
            <CardHeader>
                <CardTitle>Restaurant Admins</CardTitle>
                <CardDescription>
                    Add, edit, or remove administrators for restaurants in your country.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <AdminUserTable initialAdmins={admins} restaurants={restaurants} />
            </CardContent>
        </Card>
    </>
  );
}
