
import { restaurants, menus, menuCategories, menuItems } from '@/lib/data';
import { OrderUI } from './components/order-ui';

// This is a server component to fetch data
// NOTE: For a production app that has fully migrated to Firestore, this data fetching
// would also happen via the Firebase Admin SDK here on the server.
// However, to keep the changes client-focused and avoid setting up Admin SDK,
// we will continue to use the static data files to find the restaurant,
// and the client component `OrderUI` will fetch the dynamic menu from Firestore.

export default function OrderPage({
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
  
  // The OrderUI component will now be responsible for fetching its own menu data from Firestore.
  // We pass the restaurant and tableId to it.
  return (
    <OrderUI 
        restaurant={restaurant} 
        tableId={tableId}
    />
  );
}
