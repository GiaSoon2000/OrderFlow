import { QrList } from "./components/qr-list";

export default function QrCodeManagementPage() {
    return (
        <>
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold tracking-tight">QR Code Management</h1>
                    <p className="text-muted-foreground">Generate and manage QR codes for your tables.</p>
                </div>
            </div>
            <p className="text-muted-foreground mb-6">
                Each QR code links customers directly to your ordering page for a specific table. 
                Print these codes and place them on the corresponding tables.
            </p>
            <QrList />
        </>
    )
}
