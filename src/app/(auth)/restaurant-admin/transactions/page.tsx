
"use client";

import { useState, useEffect, useCallback } from 'react';
import { HistoryTable } from "./components/history-table";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useAuth } from '@/components/auth/auth-provider';
import { Skeleton } from '@/components/ui/skeleton';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Calendar as CalendarIcon, Download } from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';
import { cn, firebaseToDate } from '@/lib/utils';
import { format, subDays, startOfMonth, endOfMonth, startOfYear, endOfYear, startOfToday } from 'date-fns';
import type { DateRange } from 'react-day-picker';
import type { Transaction } from '@/lib/types';
import { db } from '@/lib/firebase';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

export default function TransactionHistoryPage() {
  const { user, loading: authLoading } = useAuth();
  const [allTransactions, setAllTransactions] = useState<Transaction[]>([]);
  const [filteredTransactions, setFilteredTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [date, setDate] = useState<DateRange | undefined>({
    from: startOfToday(),
    to: startOfToday()
  });
  const [totalRevenue, setTotalRevenue] = useState<number>(0);
  const { toast } = useToast();

  const fetchTransactions = useCallback(async () => {
    if (!user?.restaurantId) return;
    setLoading(true);
    try {
      const q = query(
        collection(db, "transactions"),
        where('restaurantId', '==', user.restaurantId)
      );
      const querySnapshot = await getDocs(q);
      const restaurantTransactions = querySnapshot.docs.map(doc => ({
        ...doc.data(),
        id: doc.id,
        createdAt: firebaseToDate(doc.data().createdAt),
      })) as Transaction[];
      
      restaurantTransactions.sort((a,b) => b.createdAt.getTime() - a.createdAt.getTime());
      setAllTransactions(restaurantTransactions);
    } catch (e) {
      console.error("Failed to load transactions", e);
      toast({ variant: 'destructive', title: 'Error', description: 'Could not load transactions.' });
    } finally {
      setLoading(false);
    }
  }, [user?.restaurantId, toast]);

  useEffect(() => {
    if (!authLoading) {
      fetchTransactions();
    }
  }, [user, authLoading, fetchTransactions]);
  
  const filterAndCalculate = useCallback((range: DateRange | undefined) => {
    setDate(range); // Set the date for the UI
    let transactionsToFilter = allTransactions;

    if (range?.from) {
        const fromDate = range.from;
        const toDate = range.to ? new Date(range.to.setHours(23, 59, 59, 999)) : new Date(range.from.setHours(23, 59, 59, 999));
        
        transactionsToFilter = allTransactions.filter(transaction => {
          const transactionDate = transaction.createdAt;
          return transactionDate >= fromDate && transactionDate <= toDate;
        });
    }

    setFilteredTransactions(transactionsToFilter);
    const revenue = transactionsToFilter.reduce((sum, transaction) => sum + transaction.totalAmount, 0);
    setTotalRevenue(revenue);

  }, [allTransactions]);

  useEffect(() => {
    if (allTransactions.length > 0) {
      filterAndCalculate(date);
    }
  }, [allTransactions, date, filterAndCalculate]);

  const handlePresetChange = (value: string) => {
    const now = new Date();
    let newDateRange: DateRange | undefined;
    if (value === "today") {
      newDateRange = { from: startOfToday(), to: startOfToday() };
    } else if (value === "this-month") {
      newDateRange = { from: startOfMonth(now), to: endOfMonth(now) };
    } else if (value === "last-month") {
      const lastMonth = subDays(startOfMonth(now), 1);
      newDateRange = { from: startOfMonth(lastMonth), to: endOfMonth(lastMonth) };
    } else if (value === "this-year") {
      newDateRange = { from: startOfYear(now), to: endOfYear(now) };
    } else if (value === "all-time") {
      newDateRange = undefined;
    }
    setDate(newDateRange);
  };
  
  const handleExport = () => {
    if (filteredTransactions.length === 0) {
      toast({
        variant: 'destructive',
        title: 'No Data to Export',
        description: 'There are no transactions in the selected date range.',
      });
      return;
    }

    const headers = ['Order ID', 'Date', 'Table', 'Items Ordered', 'Type', 'Guests', 'Amount'];
    const csvRows = [headers.join(',')];

    for (const transaction of filteredTransactions) {
      const itemsString = transaction.items
        .map(item => `${item.quantity}x ${item.name}`)
        .join('; ');

      const row = [
        `#${transaction.orderId.slice(-6)}`,
        `"${format(transaction.createdAt, 'yyyy-MM-dd HH:mm:ss')}"`,
        `"${transaction.tableId.replace('-', ' ')}"`,
        `"${itemsString}"`,
        `"${transaction.orderType}"`,
        transaction.pax,
        transaction.totalAmount.toFixed(2),
      ];
      csvRows.push(row.join(','));
    }

    csvRows.push('');

    const totalRow = new Array(headers.length).fill('');
    totalRow[headers.length - 2] = 'Total Revenue for Period';
    totalRow[headers.length - 1] = totalRevenue.toFixed(2);
    csvRows.push(totalRow.join(','));

    const csvString = csvRows.join('\n');
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');

    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    
    let filename;
    if (date?.from) {
        const fromDate = format(date.from, 'yyyy-MM-dd');
        const toDate = date.to ? format(date.to, 'yyyy-MM-dd') : fromDate;
        filename = `transaction-report_${fromDate}_to_${toDate}.csv`;
    } else {
        filename = 'transaction-report_all-time.csv';
    }
    
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    toast({
        title: 'Report Generated',
        description: `${filename} has been downloaded.`,
    });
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
          <div className="flex flex-col md:flex-row gap-4 mb-6 p-4 border rounded-lg bg-muted/50 items-center justify-between">
              <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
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
                        <span>All time</span>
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
                      <SelectItem value="today">Today</SelectItem>
                      <SelectItem value="this-month">This Month</SelectItem>
                      <SelectItem value="last-month">Last Month</SelectItem>
                      <SelectItem value="this-year">This Year</SelectItem>
                      <SelectItem value="all-time">All Time</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Button onClick={handleExport} disabled={loading || authLoading || filteredTransactions.length === 0}>
                    <Download className="mr-2 h-4 w-4" />
                    Generate Report
                </Button>
              </div>
          </div>

          {loading || authLoading ? (
            <Skeleton className="h-96 w-full" />
          ) : (
            <>
                <Card className="mb-6">
                    <CardHeader className="pb-2">
                        <CardDescription>Total Revenue for Selected Period</CardDescription>
                        <CardTitle className="text-4xl">${totalRevenue.toFixed(2)}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-xs text-muted-foreground">
                            From {filteredTransactions.length} completed transactions
                        </div>
                    </CardContent>
                </Card>
                <HistoryTable transactions={filteredTransactions} />
            </>
          )}

        </CardContent>
      </Card>
    </>
  );
}
