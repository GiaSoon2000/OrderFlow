"use client";

import { useEffect, useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from '@/components/ui/skeleton';
import type { User, Country } from '@/lib/types';
import { CountryAdminTable } from './components/country-admin-table';
import { api } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';

export default function WorldAdminsPage() {
  const [admins, setAdmins] = useState<User[]>([]);
  const [countries, setCountries] = useState<Country[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [allCountries, allAdmins] = await Promise.all([
        api.countries.list(),
        api.users.list({ role: 'CountryAdmin' }),
      ]);
      setCountries(allCountries as Country[]);
      setAdmins(allAdmins as User[]);

    } catch (e) {
      console.error("Failed to load global administrators data", e);
      toast({ 
          variant: 'destructive', 
          title: 'Error', 
          description: 'Could not load regional administrator data.' 
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);
  
  if (loading) {
    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Regional Administrators</h1>
                    <p className="text-muted-foreground">Manage administrators for different country regions.</p>
                </div>
            </div>
            <Card>
                <CardHeader>
                    <Skeleton className="h-6 w-48" />
                </CardHeader>
                <CardContent>
                    <Skeleton className="h-64 w-full" />
                </CardContent>
            </Card>
        </div>
    )
  }

  return (
    <div className="space-y-6">
        <div className="flex items-center justify-between">
            <div>
                <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Regional Administrators</h1>
                <p className="text-muted-foreground">Assign and manage Country Administrators across the globe.</p>
            </div>
        </div>
        <Card>
            <CardHeader>
                <CardTitle>Country Admins</CardTitle>
                <CardDescription>
                    Configure users with administrative access to specific country regions. 
                    They will have access to the Country Admin dashboard for their assigned region.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <CountryAdminTable 
                    initialAdmins={admins} 
                    countries={countries} 
                    onAdminChange={fetchData} 
                />
            </CardContent>
        </Card>
    </div>
  );
}
