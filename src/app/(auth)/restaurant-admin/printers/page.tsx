import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function PrinterSetupPage() {
    return (
        <>
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Printer Setup</h1>
                    <p className="text-muted-foreground">Manage your kitchen, bar, and dessert printers.</p>
                </div>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>Printers</CardTitle>
                    <CardDescription>
                        Add and configure printers for different kitchen stations.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <p className="text-muted-foreground">Printer management interface coming soon.</p>
                </CardContent>
            </Card>
        </>
    )
}
