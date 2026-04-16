"use client";

import { useState, useEffect } from 'react';
import { HistoryTable } from "./components/history-table";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useAuth } from '@/components/auth/auth-provider';
import { Skeleton } from '@/components/ui/skeleton';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Calendar as CalendarIcon } from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { format, subDays, startOfMonth, endOfMonth, startOfYear, endOfYear } from 'date-fns';
import type { DateRange } from 'react-day-picker';
import type { Order } from '@/lib/types';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

export default function TransactionHistoryPage() {
  const { user, loading: authLoading } = useAuth();
  const [allOrders, setAllOrders] = useState<Order[]>([]);
  const [filteredOrders, setFilteredOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [date, setDate] = useState<DateRange | undefined>();

  useEffect(() => {
    if (user?.restaurantId && !authLoading) {
      try {
        const storedOrders: Order[] = JSON.parse(localStorage.getItem('orders') || '[]').map((o: any) => ({
          ...o,
          createdAt: new Date(o.createdAt),
        }));

        const restaurantOrders = storedOrders.filter(
          (o) => o.restaurantId === user.restaurantId && o.status === 'completed'
        ).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        
        setAllOrders(restaurantOrders);
        setFilteredOrders(restaurantOrders); // Initially show all
        setLoading(false);
      } catch (e) {
        console.error("Failed to load orders", e);
        setLoading(false);
      }
    } else if (!authLoading) {
        setLoading(false);
    }
  }, [user, authLoading]);
  
  const handleGenerateReport = () => {
    if (!date?.from) { // if only from is set, filter from that day forward, if not set at all, show all
      setFilteredOrders(allOrders); 
      return;
    }
    const fromDate = date.from;
    const toDate = date.to ? new Date(date.to.setHours(23, 59, 59, 999)) : new Date(date.from.setHours(23, 59, 59, 999)); // include the whole end day
    
    const filtered = allOrders.filter(order => {
      const orderDate = order.createdAt;
      return orderDate >= fromDate && orderDate <= toDate;
    });

    setFilteredOrders(filtered);
  };

  const handlePresetChange = (value: string) => {
    const now = new Date();
    if (value === "this-month") {
      setDate({ from: startOfMonth(now), to: endOfMonth(now) });
    } else if (value === "last-month") {
      const lastMonth = subDays(startOfMonth(now), 1);
      setDate({ from: startOfMonth(lastMonth), to: endOfMonth(lastMonth) });
    } else if (value === "this-year") {
      setDate({ from: startOfYear(now), to: endOfYear(now) });
    } else if (value === "all-time") {
      setDate(undefined);
      setFilteredOrders(allOrders);
    }
  };

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Transaction History</h1>
          <p className="text-muted-foreground">View all completed orders for your restaurant.</p>
        </div>
      </div>
      <Card>
        <CardHeader>
            <CardTitle>Completed Orders</CardTitle>
            <CardDescription>A record of all fulfilled and paid orders. Use the filters below to generate a report for a specific period.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4 mb-6 p-4 border rounded-lg bg-muted/50 items-center">
              <div className="grid gap-2 flex-1 w-full">
                <span className="text-sm font-medium">Select a preset or custom date range.</span>
                <div className="flex flex-col sm:flex-row gap-2">
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        id="date"
                        variant={"outline"}
                        className={cn(
                          "w-full sm:w-[300px] justify-start text-left font-normal",
                          !date && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {date?.from ? (
                          date.to ? (
                            <>
                              {format(date.from, "LLL dd, y")} -{" "}
                              {format(date.to, "LLL dd, y")}
                            </>
                          ) : (
                            format(date.from, "LLL dd, y")
                          )
                        ) : (
                          <span>Pick a date range</span>
                        )}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        initialFocus
                        mode="range"
                        defaultMonth={date?.from}
                        selected={date}
                        onSelect={setDate}
                        numberOfMonths={2}
                      />
                    </PopoverContent>
                  </Popover>
                  <Select onValueChange={handlePresetChange}>
                    <SelectTrigger className="w-full sm:w-[180px]">
                        <SelectValue placeholder="Or select a preset" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="this-month">This Month</SelectItem>
                        <SelectItem value="last-month">Last Month</SelectItem>
                        <SelectItem value="this-year">This Year</SelectItem>
                        <SelectItem value="all-time">All Time</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Button onClick={handleGenerateReport} className="w-full md:w-auto">Generate Report</Button>
          </div>

          {loading || authLoading ? (
            <Skeleton className="h-64 w-full" />
          ) : (
            <HistoryTable orders={filteredOrders} />
          )}

        </CardContent>
      </Card>
    </>
  );
}
