import { HistoryTable } from "./components/history-table";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export default function TransactionHistoryPage() {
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
            <CardDescription>A record of all fulfilled and paid orders.</CardDescription>
        </CardHeader>
        <CardContent>
            <HistoryTable />
        </CardContent>
      </Card>
    </>
  );
}
