
"use client";

import { useState, useEffect } from 'react';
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
import { collection, query, where, getDocs, orderBy, limit, startAfter, getAggregateFromServer, sum, type DocumentSnapshot } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
    Pagination,
    PaginationContent,
    PaginationItem,
    PaginationNext,
    PaginationPrevious,
  } from "@/components/ui/pagination"

const ITEMS_PER_PAGE = 10;

export default function TransactionHistoryPage() {
  const { user, loading: authLoading } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [date, setDate] = useState<DateRange | undefined>({
    from: startOfToday(),
    to: startOfToday()
  });
  const [totalRevenue, setTotalRevenue] = useState<number>(0);
  const { toast } = useToast();

  const [currentPage, setCurrentPage] = useState(1);
  const [pageQueryCursors, setPageQueryCursors] = useState<{ [page: number]: DocumentSnapshot | null }>({ 1: null });
  const [isLastPage, setIsLastPage] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // Reset pagination when date range changes
  useEffect(() => {
    setCurrentPage(1);
    setPageQueryCursors({ 1: null });
  }, [date]);

  // Main data fetching effect
  useEffect(() => {
    if (!user?.restaurantId || authLoading) {
      if (!authLoading) setLoading(false);
      return;
    }

    const fetchPaginatedData = async () => {
      setLoading(true);
      try {
        // Base query for pagination
        let q = query(
          collection(db, "transactions"),
          where('restaurantId', '==', user.restaurantId),
          orderBy('createdAt', 'desc')
        );
        
        // Base query for aggregations (revenue)
        let revenueQuery = query(collection(db, "transactions"), where('restaurantId', '==', user.restaurantId));

        // Add date filter if present
        if (date?.from) {
            const fromDate = date.from;
            const toDate = date.to ? new Date(date.to.setHours(23, 59, 59, 999)) : new Date(fromDate.setHours(23, 59, 59, 999));
            q = query(q, where('createdAt', '>=', fromDate), where('createdAt', '<=', toDate));
            revenueQuery = query(revenueQuery, where('createdAt', '>=', fromDate), where('createdAt', '<=', toDate));
        }

        // Get total revenue for the filtered range
        const revenueSnapshot = await getAggregateFromServer(revenueQuery, {
            totalRevenue: sum('totalAmount')
        });
        setTotalRevenue(revenueSnapshot.data().totalRevenue || 0);

        // Add pagination cursor
        const cursorDoc = pageQueryCursors[currentPage];
        if (currentPage > 1 && cursorDoc) {
          q = query(q, startAfter(cursorDoc), limit(ITEMS_PER_PAGE));
        } else {
          q = query(q, limit(ITEMS_PER_PAGE));
        }

        // Execute query for current page
        const docSnapshots = await getDocs(q);
        const newTransactions = docSnapshots.docs.map(doc => ({
          ...doc.data(),
          id: doc.id,
          createdAt: firebaseToDate(doc.data().createdAt),
        })) as Transaction[];
        setTransactions(newTransactions);
        
        // Update cursors for next page and check if it's the last one
        const lastDoc = docSnapshots.docs[docSnapshots.docs.length - 1];
        if (lastDoc) {
          setPageQueryCursors(prev => ({ ...prev, [currentPage + 1]: lastDoc }));
        }
        setIsLastPage(docSnapshots.docs.length < ITEMS_PER_PAGE);

      } catch (e) {
        console.error("Failed to load transactions", e);
        toast({ variant: 'destructive', title: 'Error', description: 'Could not load transactions.' });
      } finally {
        setLoading(false);
      }
    };

    fetchPaginatedData();
  }, [user, authLoading, date, currentPage, toast]);

  const handleNextPage = () => {
    if (!isLastPage) setCurrentPage(prev => prev + 1);
  };

  const handlePrevPage = () => {
      if (currentPage > 1) setCurrentPage(prev => prev - 1);
  };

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
  
  const handleExport = async () => {
    setIsExporting(true);
    try {
        let exportQuery = query(
            collection(db, "transactions"),
            where('restaurantId', '==', user!.restaurantId),
            orderBy('createdAt', 'desc')
        );
        if (date?.from) {
            const fromDate = date.from;
            const toDate = date.to ? new Date(date.to.setHours(23, 59, 59, 999)) : new Date(fromDate.setHours(23, 59, 59, 999));
            exportQuery = query(exportQuery, where('createdAt', '>=', fromDate), where('createdAt', '<=', toDate));
        }
        
        const snapshot = await getDocs(exportQuery);
        const transactionsToExport = snapshot.docs.map(d => ({...d.data(), createdAt: firebaseToDate(d.data().createdAt)})) as Transaction[];

        if (transactionsToExport.length === 0) {
            toast({
              variant: 'destructive',
              title: 'No Data to Export',
              description: 'There are no transactions in the selected date range.',
            });
            return;
        }

        const headers = ['Order ID', 'Date', 'Table', 'Items Ordered', 'Type', 'Guests', 'Amount'];
        const csvRows = [headers.join(',')];

        for (const transaction of transactionsToExport) {
            const itemsString = transaction.items.map(item => `${item.quantity}x ${item.name}`).join('; ');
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
        
        let filename = date?.from 
            ? `transaction-report_${format(date.from, 'yyyy-MM-dd')}_to_${date.to ? format(date.to, 'yyyy-MM-dd') : format(date.from, 'yyyy-MM-dd')}.csv`
            : 'transaction-report_all-time.csv';
        
        link.setAttribute('download', filename);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        toast({ title: 'Report Generated', description: `${filename} has been downloaded.` });

    } catch (e) {
      console.error("Failed to export transactions", e);
      toast({ variant: 'destructive', title: 'Error', description: 'Could not generate transaction report.' });
    } finally {
      setIsExporting(false);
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
                <Button onClick={handleExport} disabled={loading || authLoading || isExporting}>
                    <Download className="mr-2 h-4 w-4" />
                    {isExporting ? "Generating..." : "Generate Report"}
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
                            Calculated across all matching transactions.
                        </div>
                    </CardContent>
                </Card>
                <HistoryTable transactions={transactions} />
                <div className="mt-6">
                    <Pagination>
                        <PaginationContent>
                            <PaginationItem>
                            <PaginationPrevious
                                onClick={handlePrevPage}
                                aria-disabled={currentPage === 1}
                                className={currentPage === 1 ? "pointer-events-none opacity-50" : ""}
                            />
                            </PaginationItem>
                            <PaginationItem>
                            <PaginationNext
                                onClick={handleNextPage}
                                aria-disabled={isLastPage}
                                className={isLastPage ? "pointer-events-none opacity-50" : ""}
                            />
                            </PaginationItem>
                        </PaginationContent>
                    </Pagination>
                </div>
            </>
          )}

        </CardContent>
      </Card>
    </>
  );
}
