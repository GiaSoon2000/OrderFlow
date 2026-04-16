import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Globe, Building, DollarSign, ListOrdered } from "lucide-react";
import { CountryTable } from "./components/country-table";
import { countries, restaurants, orders as allInitialOrders } from "@/lib/data";
import type { Order } from "@/lib/types";

export default function WorldAdminDashboard() {
  // In a real app, this would be fetched from a persistent database.
  // For this demo, we can assume localStorage holds the most current order data.
  // This component is a Server Component, so we cannot access localStorage directly.
  // We will use the initial data as a fallback. A more robust solution would
  // involve an API route or server action to fetch this data.
  const orders: Order[] = allInitialOrders.map(o => ({...o, createdAt: new Date(o.createdAt)}));

  const totalRevenue = orders.reduce((sum, order) => sum + order.totalAmount, 0);
  const totalOrders = orders.length;
  const activeCountries = countries.filter(c => c.status === 'active').length;
  const activeRestaurants = restaurants.filter(r => r.status === 'active').length;

  return (
    <>
      <div className="grid gap-4 md:grid-cols-2 md:gap-8 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${totalRevenue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
            <p className="text-xs text-muted-foreground">Across all restaurants</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
            <ListOrdered className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">+{totalOrders.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">From all time</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Countries</CardTitle>
            <Globe className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeCountries}</div>
            <p className="text-xs text-muted-foreground">out of {countries.length} total</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Restaurants</CardTitle>
            <Building className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeRestaurants}</div>
            <p className="text-xs text-muted-foreground">out of {restaurants.length} total</p>
          </CardContent>
        </Card>
      </div>
      <div>
        <h2 className="text-2xl font-bold tracking-tight my-4">Country Management</h2>
        <CountryTable restaurants={restaurants} />
      </div>
    </>
  );
}
