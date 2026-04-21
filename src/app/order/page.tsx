
import { restaurants } from '@/lib/data';
import { OrderUI } from './components/order-ui';
import { db } from '@/lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import type { QRTable } from '@/lib/types';


export default async function OrderPage({
  searchParams,
}: {
  searchParams: { restaurantId?: string; tableId?: string };
}) {
  const { restaurantId, tableId } = searchParams;

  if (!restaurantId || !tableId) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <p className="text-destructive">Missing restaurant or table information.</p>
      </div>
    );
  }

  // Find the base restaurant info from static data
  const restaurant = restaurants.find((r) => r.id === restaurantId);
  
  if (!restaurant) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <p className="text-destructive">Restaurant not found.</p>
      </div>
    );
  }
  
  let tableName = tableId.replace('-', ' '); // Fallback to tableId, formatted.
  try {
    const tableDocRef = doc(db, 'qrTables', tableId);
    const tableDocSnap = await getDoc(tableDocRef);

    if (tableDocSnap.exists()) {
      tableName = (tableDocSnap.data() as QRTable).tableName;
    } else {
        console.warn(`Table with id ${tableId} not found in Firestore.`);
    }
  } catch (error) {
    console.error("Error fetching table name from Firestore:", error);
  }

  // The OrderUI component will now be responsible for fetching its own menu data from Firestore.
  // We pass the restaurant and tableId to it.
  return (
    <OrderUI 
        restaurant={restaurant} 
        tableId={tableId}
        tableName={tableName}
    />
  );
}

