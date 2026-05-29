
"use client";

import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/components/auth/auth-provider';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from '@/components/ui/skeleton';
import type { User, Restaurant } from '@/lib/types';
import { AdminUserTable } from './components/admin-user-table';
import { api } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';

export default function CountryAdminsPage() {
  const { user, loading: authLoading } = useAuth();
  const [admins, setAdmins] = useState<User[]>([]);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchData = useCallback(async (countryId: string) => {
    setLoading(true);
    try {
      const [countryRestaurants, countryAdmins] = await Promise.all([
        api.restaurants.list({ countryId }),
        api.users.list({ role: 'RestaurantAdmin', countryId }),
      ]);
      setRestaurants(countryRestaurants as Restaurant[]);
      setAdmins(countryAdmins as User[]);
    } catch (e) {
      console.error("Failed to load admins data", e);
      toast({ variant: 'destructive', title: 'Error', description: 'Could not load administrator data.' });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    if (user?.countryId) {
      fetchData(user.countryId);
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [user, authLoading, fetchData]);
  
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
                <AdminUserTable initialAdmins={admins} restaurants={restaurants} onAdminChange={() => user?.countryId && fetchData(user.countryId)} />
            </CardContent>
        </Card>
    </>
  );
}
