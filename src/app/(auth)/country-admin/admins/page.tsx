
"use client";

import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/components/auth/auth-provider';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from '@/components/ui/skeleton';
import type { User, Restaurant } from '@/lib/types';
import { AdminUserTable } from './components/admin-user-table';
import { db } from '@/lib/firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';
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
      // Fetch restaurants for the country
      const restaurantsQuery = query(collection(db, "restaurants"), where("countryId", "==", countryId));
      const restaurantsSnapshot = await getDocs(restaurantsQuery);
      const countryRestaurants = restaurantsSnapshot.docs.map(doc => ({...doc.data(), id: doc.id})) as Restaurant[];
      setRestaurants(countryRestaurants);
      
      const restaurantIds = countryRestaurants.map(r => r.id);

      // Fetch restaurant admins for those restaurants
      if (restaurantIds.length > 0) {
        // Firestore 'in' query has a limit of 30 elements. For a larger number of restaurants, batching is needed.
        const adminPromises = [];
        for (let i = 0; i < restaurantIds.length; i += 30) {
            const batchIds = restaurantIds.slice(i, i + 30);
            const adminsQuery = query(collection(db, "users"), where("restaurantId", "in", batchIds), where("role", "==", "RestaurantAdmin"));
            adminPromises.push(getDocs(adminsQuery));
        }

        const adminSnapshots = await Promise.all(adminPromises);
        const countryAdmins = adminSnapshots.flatMap(snapshot => 
            snapshot.docs.map(doc => ({...doc.data(), id: doc.id})) as User[]
        );
        setAdmins(countryAdmins);
      } else {
        setAdmins([]);
      }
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
