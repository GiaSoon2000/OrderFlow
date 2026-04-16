import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function QrCodeManagementPage() {
    return (
        <>
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold tracking-tight">QR Code Management</h1>
                    <p className="text-muted-foreground">Generate and manage QR codes for your tables.</p>
                </div>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>Table QR Codes</CardTitle>
                    <CardDescription>
                        Each QR code links customers directly to your ordering page for a specific table.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <p className="text-muted-foreground">QR code generation and list coming soon.</p>
                </CardContent>
            </Card>
        </>
    )
}
