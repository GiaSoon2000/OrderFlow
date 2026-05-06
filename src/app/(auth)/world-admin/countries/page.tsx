
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { CountryTable } from "../components/country-table";

export default function WorldCountriesPage() {
  return (
    <>
        <div className="flex items-center justify-between mb-6">
            <div>
                <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Country Management</h1>
                <p className="text-muted-foreground">Manage and monitor performance across all countries.</p>
            </div>
        </div>
        <Card>
            <CardHeader>
                <CardTitle>Country Performance & Settings</CardTitle>
                <CardDescription>
                    Overview of revenue, transactions, and status for every active region. 
                    Drill down into a country dashboard to see detailed restaurant stats.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <CountryTable />
            </CardContent>
        </Card>
    </>
  );
}
