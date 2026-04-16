import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { InventoryList } from "./components/inventory-list";

export default function InventoryManagementPage() {
    return (
        <>
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Inventory Management</h1>
                    <p className="text-muted-foreground">Track and manage your restaurant's stock levels.</p>
                </div>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>Stock Items</CardTitle>
                    <CardDescription>
                        Monitor current stock, set reorder levels, and manage suppliers. Low stock items will trigger automatic purchase orders.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <InventoryList />
                </CardContent>
            </Card>
        </>
    )
}
