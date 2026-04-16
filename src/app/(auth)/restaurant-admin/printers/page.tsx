import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PrinterList } from "./components/printer-list";

export default function PrinterSetupPage() {
    return (
        <>
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Printer Setup</h1>
                    <p className="text-muted-foreground">Manage your kitchen, bar, and dessert printers.</p>
                </div>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>Configured Printers</CardTitle>
                    <CardDescription>
                        Add and configure printers for different kitchen stations. Orders will be routed to the correct printer based on the item's station.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <PrinterList />
                </CardContent>
            </Card>
        </>
    )
}
