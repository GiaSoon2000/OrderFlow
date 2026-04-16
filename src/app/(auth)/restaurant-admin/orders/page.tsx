import { OrderBoard } from "./components/order-board";

export default function LiveOrdersPage() {
    return (
      <>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Live Orders</h1>
            <p className="text-muted-foreground">Manage incoming orders in real-time.</p>
          </div>
        </div>
        <OrderBoard />
      </>
    );
  }