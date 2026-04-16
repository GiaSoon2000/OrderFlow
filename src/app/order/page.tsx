import { restaurants, menus, menuCategories, menuItems } from '@/lib/data';
import { OrderUI } from './components/order-ui';

// This is a server component to fetch data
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

  const restaurant = restaurants.find((r) => r.id === restaurantId);
  const menu = menus.find((m) => m.restaurantId === restaurantId);
  
  if (!restaurant || !menu) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <p className="text-destructive">Restaurant not found.</p>
      </div>
    );
  }

  const categories = menuCategories.filter((c) => c.menuId === menu.id);
  const items = menuItems.filter((i) => categories.map(c => c.id).includes(i.categoryId));

  return (
    <OrderUI 
        restaurant={restaurant} 
        categories={categories} 
        items={items}
        tableId={tableId}
    />
  );
}
