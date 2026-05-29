import { PrismaClient, OrderType, PaymentMethod, Status, UserRole, OrderStatus, PaymentStatus, PrinterStation, MenuItemStation, InventoryUnit } from '@prisma/client';

const prisma = new PrismaClient();

// Map hyphenated frontend values to Prisma enum names
function toOrderType(v: string): OrderType {
  return v === 'dine-in' ? OrderType.dine_in : OrderType.take_away;
}

function toPaymentMethod(v: string): PaymentMethod {
  if (v === 'e-wallet') return PaymentMethod.e_wallet;
  if (v === 'card') return PaymentMethod.card;
  return PaymentMethod.cash;
}

async function main() {
  console.log('Seeding database...');

  // Countries
  const countries = [
    { id: 'country-us', name: 'United States', status: Status.active },
    { id: 'country-ca', name: 'Canada', status: Status.active },
    { id: 'country-mx', name: 'Mexico', status: Status.inactive },
    { id: 'country-gb', name: 'United Kingdom', status: Status.active },
  ];
  for (const c of countries) {
    await prisma.country.upsert({ where: { id: c.id }, update: c, create: c });
  }
  console.log(`Seeded ${countries.length} countries`);

  // Restaurants
  const restaurants = [
    { id: 'resto-1', name: 'Burger Palace', countryId: 'country-us', address: '123 Main St, Anytown, USA', status: Status.active, stripeAccountId: 'acct_123', createdAt: new Date('2023-01-15') },
    { id: 'resto-2', name: 'Pizza Heaven', countryId: 'country-us', address: '456 Oak Ave, Anytown, USA', status: Status.active, stripeAccountId: 'acct_456', createdAt: new Date('2023-02-20') },
    { id: 'resto-3', name: 'Sushi World', countryId: 'country-ca', address: '789 Maple Rd, Toronto, CA', status: Status.active, stripeAccountId: 'acct_789', createdAt: new Date('2023-03-10') },
    { id: 'resto-4', name: 'Taco Town', countryId: 'country-ca', address: '101 Pine Ln, Vancouver, CA', status: Status.inactive, stripeAccountId: 'acct_101', createdAt: new Date('2023-04-05') },
  ];
  for (const r of restaurants) {
    await prisma.restaurant.upsert({ where: { id: r.id }, update: r, create: r });
  }
  console.log(`Seeded ${restaurants.length} restaurants`);

  // Users
  const users = [
    { id: 'user-world-admin', email: 'world@admin.com', role: UserRole.WorldAdmin },
    { id: 'user-country-admin-us', email: 'usa@admin.com', role: UserRole.CountryAdmin, countryId: 'country-us' },
    { id: 'user-country-admin-ca', email: 'canada@admin.com', role: UserRole.CountryAdmin, countryId: 'country-ca' },
    { id: 'user-resto-admin-1', email: 'burger@admin.com', role: UserRole.RestaurantAdmin, restaurantId: 'resto-1', countryId: 'country-us' },
    { id: 'user-resto-admin-2', email: 'pizza@admin.com', role: UserRole.RestaurantAdmin, restaurantId: 'resto-2', countryId: 'country-us' },
  ];
  for (const u of users) {
    await prisma.user.upsert({ where: { id: u.id }, update: u, create: u });
  }
  console.log(`Seeded ${users.length} users`);

  // Menus
  const menus = [
    { id: 'menu-1', restaurantId: 'resto-1', name: 'Main Menu' },
    { id: 'menu-2', restaurantId: 'resto-2', name: 'Lunch & Dinner' },
    { id: 'menu-3', restaurantId: 'resto-3', name: 'All Day Menu' },
  ];
  for (const m of menus) {
    await prisma.menu.upsert({ where: { id: m.id }, update: m, create: m });
  }
  console.log(`Seeded ${menus.length} menus`);

  // Menu Categories
  const categories = [
    { id: 'cat-1-burgers', menuId: 'menu-1', name: 'Burgers', sortOrder: 1 },
    { id: 'cat-1-sides', menuId: 'menu-1', name: 'Sides', sortOrder: 2 },
    { id: 'cat-1-drinks', menuId: 'menu-1', name: 'Drinks', sortOrder: 3 },
    { id: 'cat-2-appetizers', menuId: 'menu-2', name: 'Appetizers', sortOrder: 0 },
    { id: 'cat-2-pizzas', menuId: 'menu-2', name: 'Pizzas', sortOrder: 1 },
    { id: 'cat-2-pastas', menuId: 'menu-2', name: 'Pastas', sortOrder: 2 },
    { id: 'cat-2-drinks', menuId: 'menu-2', name: 'Beverages', sortOrder: 3 },
    { id: 'cat-2-desserts', menuId: 'menu-2', name: 'Desserts', sortOrder: 4 },
  ];
  for (const c of categories) {
    await prisma.menuCategory.upsert({ where: { id: c.id }, update: c, create: c });
  }
  console.log(`Seeded ${categories.length} menu categories`);

  // Menu Items
  const items = [
    // Burger Palace
    { id: 'item-1', categoryId: 'cat-1-burgers', name: 'Classic Burger', description: 'A juicy beef patty with lettuce, tomato, and our special sauce.', price: 12.99, imageUrl: 'https://picsum.photos/seed/burger/600/400', imageHint: 'burger', available: true, station: MenuItemStation.kitchen, recipe: [{ inventoryItemId: 'inv-1', quantity: 1 }, { inventoryItemId: 'inv-2', quantity: 1 }, { inventoryItemId: 'inv-6', quantity: 0.2 }, { inventoryItemId: 'inv-7', quantity: 0.05 }] },
    { id: 'item-2', categoryId: 'cat-1-burgers', name: 'Cheese Burger', description: 'Our classic burger with a slice of American cheese.', price: 13.99, imageUrl: 'https://picsum.photos/seed/burger/600/400', imageHint: 'burger', available: true, station: MenuItemStation.kitchen, recipe: [{ inventoryItemId: 'inv-1', quantity: 1 }, { inventoryItemId: 'inv-2', quantity: 1 }, { inventoryItemId: 'inv-3', quantity: 1 }, { inventoryItemId: 'inv-6', quantity: 0.2 }, { inventoryItemId: 'inv-7', quantity: 0.05 }] },
    { id: 'item-3', categoryId: 'cat-1-sides', name: 'French Fries', description: 'Crispy golden french fries.', price: 4.99, imageUrl: 'https://picsum.photos/seed/fries/600/400', imageHint: 'french fries', available: true, station: MenuItemStation.kitchen, recipe: [{ inventoryItemId: 'inv-4', quantity: 0.2 }] },
    { id: 'item-4', categoryId: 'cat-1-drinks', name: 'Cola', description: 'A refreshing can of cola.', price: 2.50, imageUrl: 'https://picsum.photos/seed/cocktail/600/400', imageHint: 'cola drink', available: true, station: MenuItemStation.bar, recipe: [{ inventoryItemId: 'inv-5', quantity: 0.1 }] },
    // Pizza Heaven
    { id: 'item-p1', categoryId: 'cat-2-appetizers', name: 'Garlic Bread', description: 'Toasted bread with garlic, butter, and herbs.', price: 6.50, imageUrl: 'https://picsum.photos/seed/garlicbread/600/400', imageHint: 'garlic bread', available: true, station: MenuItemStation.kitchen, recipe: [{ inventoryItemId: 'inv-p13', quantity: 1 }, { inventoryItemId: 'inv-p14', quantity: 0.02 }] },
    { id: 'item-p2', categoryId: 'cat-2-appetizers', name: 'Bruschetta', description: 'Grilled bread with tomatoes, garlic, and olive oil.', price: 8.00, imageUrl: 'https://picsum.photos/seed/bruschetta/600/400', imageHint: 'bruschetta', available: true, station: MenuItemStation.kitchen, recipe: [{ inventoryItemId: 'inv-p13', quantity: 1 }, { inventoryItemId: 'inv-p4', quantity: 0.05 }, { inventoryItemId: 'inv-p14', quantity: 0.02 }] },
    { id: 'item-5', categoryId: 'cat-2-pizzas', name: 'Pepperoni Pizza', description: 'Classic pizza with spicy pepperoni and mozzarella.', price: 18.00, imageUrl: 'https://picsum.photos/seed/pizza/600/400', imageHint: 'pizza', available: true, station: MenuItemStation.kitchen, recipe: [{ inventoryItemId: 'inv-p1', quantity: 1 }, { inventoryItemId: 'inv-p2', quantity: 0.2 }, { inventoryItemId: 'inv-p3', quantity: 0.1 }, { inventoryItemId: 'inv-p4', quantity: 0.25 }] },
    { id: 'item-6', categoryId: 'cat-2-pizzas', name: 'Margherita Pizza', description: 'Simple and delicious with fresh tomatoes and basil.', price: 16.00, imageUrl: 'https://picsum.photos/seed/pizza/600/400', imageHint: 'pizza', available: false, station: MenuItemStation.kitchen, recipe: [{ inventoryItemId: 'inv-p1', quantity: 1 }, { inventoryItemId: 'inv-p2', quantity: 0.2 }, { inventoryItemId: 'inv-p4', quantity: 0.25 }] },
    { id: 'item-p3', categoryId: 'cat-2-pizzas', name: 'Veggie Supreme', description: 'Loaded with bell peppers, onions, olives, and mushrooms.', price: 17.50, imageUrl: 'https://picsum.photos/seed/veggiepizza/600/400', imageHint: 'vegetarian pizza', available: true, station: MenuItemStation.kitchen, recipe: [{ inventoryItemId: 'inv-p1', quantity: 1 }, { inventoryItemId: 'inv-p2', quantity: 0.2 }, { inventoryItemId: 'inv-p4', quantity: 0.25 }] },
    { id: 'item-7', categoryId: 'cat-2-pastas', name: 'Spaghetti Bolognese', description: 'A rich and hearty meat sauce over spaghetti.', price: 15.50, imageUrl: 'https://picsum.photos/seed/pasta/600/400', imageHint: 'pasta', available: true, station: MenuItemStation.kitchen, recipe: [{ inventoryItemId: 'inv-p5', quantity: 0.2 }, { inventoryItemId: 'inv-p7', quantity: 0.15 }, { inventoryItemId: 'inv-p4', quantity: 0.1 }] },
    { id: 'item-p4', categoryId: 'cat-2-pastas', name: 'Fettuccine Alfredo', description: 'Creamy parmesan sauce over fettuccine pasta.', price: 16.50, imageUrl: 'https://picsum.photos/seed/pasta/600/400', imageHint: 'fettuccine alfredo', available: true, station: MenuItemStation.kitchen, recipe: [{ inventoryItemId: 'inv-p6', quantity: 0.2 }, { inventoryItemId: 'inv-p8', quantity: 0.05 }] },
    { id: 'item-p5', categoryId: 'cat-2-drinks', name: 'Mineral Water', description: 'Still or sparkling water.', price: 2.00, imageUrl: 'https://picsum.photos/seed/water/600/400', imageHint: 'water bottle', available: true, station: MenuItemStation.bar, recipe: [{ inventoryItemId: 'inv-p9', quantity: 1 }] },
    { id: 'item-p6', categoryId: 'cat-2-drinks', name: 'Iced Tea', description: 'Freshly brewed and chilled iced tea.', price: 3.00, imageUrl: 'https://picsum.photos/seed/icedtea/600/400', imageHint: 'iced tea', available: true, station: MenuItemStation.bar, recipe: [{ inventoryItemId: 'inv-p10', quantity: 1 }] },
    { id: 'item-8', categoryId: 'cat-2-desserts', name: 'Tiramisu', description: 'Classic Italian coffee-flavored dessert.', price: 7.00, imageUrl: 'https://picsum.photos/seed/dessert/600/400', imageHint: 'tiramisu', available: true, station: MenuItemStation.kitchen, recipe: [{ inventoryItemId: 'inv-p11', quantity: 0.03 }] },
    { id: 'item-p7', categoryId: 'cat-2-desserts', name: 'Lava Cake', description: 'Warm chocolate cake with a gooey molten center.', price: 8.50, imageUrl: 'https://picsum.photos/seed/dessert/600/400', imageHint: 'chocolate cake', available: true, station: MenuItemStation.kitchen, recipe: [{ inventoryItemId: 'inv-p12', quantity: 0.1 }] },
  ];
  for (const item of items) {
    await prisma.menuItem.upsert({ where: { id: item.id }, update: item, create: item });
  }
  console.log(`Seeded ${items.length} menu items`);

  // QR Tables
  const tables = [
    // Burger Palace
    { id: 'table-1', restaurantId: 'resto-1', tableName: 'Table 1', qrUrl: '', status: Status.active },
    { id: 'table-2', restaurantId: 'resto-1', tableName: 'Table 2', qrUrl: '', status: Status.active },
    { id: 'table-3', restaurantId: 'resto-1', tableName: 'Table 3', qrUrl: '', status: Status.active },
    { id: 'table-4', restaurantId: 'resto-1', tableName: 'Table 4', qrUrl: '', status: Status.active },
    { id: 'table-5', restaurantId: 'resto-1', tableName: 'Table 5', qrUrl: '', status: Status.active },
    { id: 'table-6', restaurantId: 'resto-1', tableName: 'Patio 1', qrUrl: '', status: Status.active },
    { id: 'table-7', restaurantId: 'resto-1', tableName: 'Patio 2', qrUrl: '', status: Status.inactive },
    { id: 'table-8', restaurantId: 'resto-1', tableName: 'Bar Seat 1', qrUrl: '', status: Status.active },
    { id: 'table-9', restaurantId: 'resto-1', tableName: 'Bar Seat 2', qrUrl: '', status: Status.active },
    { id: 'table-10', restaurantId: 'resto-1', tableName: 'VIP Booth', qrUrl: '', status: Status.active },
    // Pizza Heaven
    { id: 'table-p1', restaurantId: 'resto-2', tableName: 'Table 1', qrUrl: '', status: Status.active },
    { id: 'table-p2', restaurantId: 'resto-2', tableName: 'Table 2', qrUrl: '', status: Status.active },
    { id: 'table-p3', restaurantId: 'resto-2', tableName: 'Table 3', qrUrl: '', status: Status.active },
    { id: 'table-p4', restaurantId: 'resto-2', tableName: 'Table 4', qrUrl: '', status: Status.active },
    { id: 'table-p5', restaurantId: 'resto-2', tableName: 'Table 5', qrUrl: '', status: Status.active },
    { id: 'table-p6', restaurantId: 'resto-2', tableName: 'Table 6', qrUrl: '', status: Status.active },
    { id: 'table-p7', restaurantId: 'resto-2', tableName: 'Table 7', qrUrl: '', status: Status.active },
    { id: 'table-p8', restaurantId: 'resto-2', tableName: 'Table 8', qrUrl: '', status: Status.active },
    { id: 'table-p9', restaurantId: 'resto-2', tableName: 'Table 9', qrUrl: '', status: Status.active },
    { id: 'table-p10', restaurantId: 'resto-2', tableName: 'Table 10', qrUrl: '', status: Status.active },
  ];
  for (const t of tables) {
    await prisma.qrTable.upsert({ where: { id: t.id }, update: t, create: t });
  }
  console.log(`Seeded ${tables.length} QR tables`);

  // Orders
  const now = new Date('2026-05-29T12:00:00Z');
  const min = (n: number) => new Date(now.getTime() - n * 60 * 1000);
  const days = (n: number) => new Date(now.getTime() - n * 24 * 60 * 60 * 1000);

  const orders = [
    { id: 'order-1', restaurantId: 'resto-1', tableId: 'table-1', items: [{ name: 'Classic Burger', quantity: 2, price: 12.99, station: 'kitchen' }, { name: 'French Fries', quantity: 1, price: 4.99, station: 'kitchen' }], totalAmount: 30.97, status: OrderStatus.new, paymentStatus: PaymentStatus.paid, orderType: toOrderType('dine-in'), pax: 2, createdAt: min(2) },
    { id: 'order-2', restaurantId: 'resto-1', tableId: 'table-2', items: [{ name: 'Cheese Burger', quantity: 1, price: 13.99, station: 'kitchen' }], totalAmount: 13.99, status: OrderStatus.accepted, paymentStatus: PaymentStatus.paid, orderType: toOrderType('dine-in'), pax: 1, createdAt: min(5) },
    { id: 'order-3', restaurantId: 'resto-1', tableId: 'table-1', items: [{ name: 'Cola', quantity: 4, price: 2.50, station: 'bar' }], totalAmount: 10.00, status: OrderStatus.preparing, paymentStatus: PaymentStatus.paid, orderType: toOrderType('dine-in'), pax: 4, createdAt: min(8) },
    { id: 'order-4', restaurantId: 'resto-1', tableId: 'table-2', items: [{ name: 'Classic Burger', quantity: 1, price: 12.99, station: 'kitchen' }], totalAmount: 12.99, status: OrderStatus.ready, paymentStatus: PaymentStatus.paid, orderType: toOrderType('take-away'), pax: 1, createdAt: min(12) },
    { id: 'order-5', restaurantId: 'resto-1', tableId: 'table-1', items: [{ name: 'Cheese Burger', quantity: 2, price: 13.99, station: 'kitchen' }, { name: 'Cola', quantity: 2, price: 2.50, station: 'bar' }], totalAmount: 32.98, status: OrderStatus.completed, paymentStatus: PaymentStatus.paid, orderType: toOrderType('dine-in'), pax: 2, createdAt: min(20) },
    { id: 'order-6', restaurantId: 'resto-1', tableId: 'table-1', items: [{ name: 'French Fries', quantity: 1, price: 4.99, station: 'kitchen' }], totalAmount: 4.99, status: OrderStatus.cancelled, paymentStatus: PaymentStatus.pending, orderType: toOrderType('dine-in'), pax: 1, createdAt: min(30) },
    { id: 'order-7', restaurantId: 'resto-2', tableId: 'table-p1', items: [{ name: 'Pepperoni Pizza', quantity: 1, price: 18.00, station: 'kitchen' }, { name: 'Mineral Water', quantity: 2, price: 2.00, station: 'bar' }], totalAmount: 22.00, status: OrderStatus.completed, paymentStatus: PaymentStatus.paid, orderType: toOrderType('dine-in'), pax: 2, createdAt: days(1) },
    { id: 'order-8', restaurantId: 'resto-2', tableId: 'table-p2', items: [{ name: 'Spaghetti Bolognese', quantity: 2, price: 15.50, station: 'kitchen' }], totalAmount: 31.00, status: OrderStatus.completed, paymentStatus: PaymentStatus.paid, orderType: toOrderType('dine-in'), pax: 2, createdAt: days(2) },
    { id: 'order-9', restaurantId: 'resto-2', tableId: 'table-p1', items: [{ name: 'Veggie Supreme', quantity: 1, price: 17.50, station: 'kitchen' }], totalAmount: 17.50, status: OrderStatus.new, paymentStatus: PaymentStatus.paid, orderType: toOrderType('dine-in'), pax: 1, createdAt: min(3) },
  ];
  for (const o of orders) {
    await prisma.order.upsert({ where: { id: o.id }, update: o, create: o });
  }
  console.log(`Seeded ${orders.length} orders`);

  // Printers
  const printers = [
    { id: 'printer-1', restaurantId: 'resto-1', name: 'Kitchen Printer', ipAddress: '192.168.1.100', station: PrinterStation.kitchen, status: 'online' },
    { id: 'printer-2', restaurantId: 'resto-1', name: 'Bar Printer', ipAddress: '192.168.1.101', station: PrinterStation.bar, status: 'online' },
    { id: 'printer-4', restaurantId: 'resto-1', name: 'Cashier Receipt Printer', ipAddress: '192.168.1.103', station: PrinterStation.cashier, status: 'online' },
    { id: 'printer-p1', restaurantId: 'resto-2', name: 'Pizza Kitchen', ipAddress: '192.168.2.100', station: PrinterStation.kitchen, status: 'online' },
    { id: 'printer-p2', restaurantId: 'resto-2', name: 'Pizza Bar', ipAddress: '192.168.2.101', station: PrinterStation.bar, status: 'online' },
    { id: 'printer-p3', restaurantId: 'resto-2', name: 'Pizza Cashier', ipAddress: '192.168.2.103', station: PrinterStation.cashier, status: 'online' },
  ];
  for (const p of printers) {
    await prisma.printer.upsert({ where: { id: p.id }, update: p, create: p });
  }
  console.log(`Seeded ${printers.length} printers`);

  // Inventory Items
  const inventory = [
    // Burger Palace
    { id: 'inv-1', restaurantId: 'resto-1', name: 'Beef Patties', stock: 100, unit: InventoryUnit.units, reorderLevel: 50, supplier: 'Meat Kings' },
    { id: 'inv-2', restaurantId: 'resto-1', name: 'Burger Buns', stock: 200, unit: InventoryUnit.units, reorderLevel: 100, supplier: 'Bakery Co.' },
    { id: 'inv-3', restaurantId: 'resto-1', name: 'American Cheese Slices', stock: 500, unit: InventoryUnit.units, reorderLevel: 200, supplier: 'Dairy Farm' },
    { id: 'inv-4', restaurantId: 'resto-1', name: 'Potatoes', stock: 50, unit: InventoryUnit.kg, reorderLevel: 25, supplier: 'Farm Fresh' },
    { id: 'inv-5', restaurantId: 'resto-1', name: 'Cola Syrup', stock: 10, unit: InventoryUnit.liters, reorderLevel: 5, supplier: 'Soda Inc.' },
    { id: 'inv-6', restaurantId: 'resto-1', name: 'Lettuce', stock: 20, unit: InventoryUnit.units, reorderLevel: 10, supplier: 'Farm Fresh' },
    { id: 'inv-7', restaurantId: 'resto-1', name: 'Tomatoes', stock: 15, unit: InventoryUnit.kg, reorderLevel: 10, supplier: 'Farm Fresh' },
    // Pizza Heaven
    { id: 'inv-p1', restaurantId: 'resto-2', name: 'Pizza Dough', stock: 150, unit: InventoryUnit.units, reorderLevel: 75, supplier: 'Dough Boys' },
    { id: 'inv-p2', restaurantId: 'resto-2', name: 'Mozzarella Cheese', stock: 40, unit: InventoryUnit.kg, reorderLevel: 20, supplier: 'Dairy Farm' },
    { id: 'inv-p3', restaurantId: 'resto-2', name: 'Pepperoni', stock: 15, unit: InventoryUnit.kg, reorderLevel: 5, supplier: 'Meat Kings' },
    { id: 'inv-p4', restaurantId: 'resto-2', name: 'Tomato Sauce', stock: 30, unit: InventoryUnit.liters, reorderLevel: 15, supplier: 'Sauce Masters' },
    { id: 'inv-p5', restaurantId: 'resto-2', name: 'Spaghetti', stock: 30, unit: InventoryUnit.kg, reorderLevel: 10, supplier: 'Pasta Co.' },
    { id: 'inv-p6', restaurantId: 'resto-2', name: 'Fettuccine', stock: 25, unit: InventoryUnit.kg, reorderLevel: 10, supplier: 'Pasta Co.' },
    { id: 'inv-p7', restaurantId: 'resto-2', name: 'Ground Beef', stock: 20, unit: InventoryUnit.kg, reorderLevel: 8, supplier: 'Meat Kings' },
    { id: 'inv-p8', restaurantId: 'resto-2', name: 'Parmesan Cheese', stock: 15, unit: InventoryUnit.kg, reorderLevel: 5, supplier: 'Dairy Farm' },
    { id: 'inv-p9', restaurantId: 'resto-2', name: 'Bottled Water', stock: 200, unit: InventoryUnit.units, reorderLevel: 50, supplier: 'Beverage Dist.' },
    { id: 'inv-p10', restaurantId: 'resto-2', name: 'Tea Bags', stock: 500, unit: InventoryUnit.units, reorderLevel: 100, supplier: 'Beverage Dist.' },
    { id: 'inv-p11', restaurantId: 'resto-2', name: 'Coffee', stock: 10, unit: InventoryUnit.kg, reorderLevel: 3, supplier: 'Bean Bros.' },
    { id: 'inv-p12', restaurantId: 'resto-2', name: 'Chocolate', stock: 12, unit: InventoryUnit.kg, reorderLevel: 4, supplier: 'Sweet Supply' },
    { id: 'inv-p13', restaurantId: 'resto-2', name: 'Bread Loaf', stock: 80, unit: InventoryUnit.units, reorderLevel: 30, supplier: 'Bakery Co.' },
    { id: 'inv-p14', restaurantId: 'resto-2', name: 'Garlic Butter', stock: 8, unit: InventoryUnit.kg, reorderLevel: 3, supplier: 'Dairy Farm' },
  ];
  for (const inv of inventory) {
    await prisma.inventoryItem.upsert({ where: { id: inv.id }, update: inv, create: inv });
  }
  console.log(`Seeded ${inventory.length} inventory items`);

  // Transactions for completed orders
  const transactions = [
    { id: 'txn-5', orderId: 'order-5', restaurantId: 'resto-1', tableId: 'table-1', items: [{ name: 'Cheese Burger', quantity: 2, price: 13.99, station: 'kitchen' }, { name: 'Cola', quantity: 2, price: 2.50, station: 'bar' }], totalAmount: 36.28, paymentMethod: PaymentMethod.card, pax: 2, orderType: OrderType.dine_in, createdAt: new Date(now.getTime() - 20 * 60 * 1000) },
    { id: 'txn-7', orderId: 'order-7', restaurantId: 'resto-2', tableId: 'table-p1', items: [{ name: 'Pepperoni Pizza', quantity: 1, price: 18.00, station: 'kitchen' }, { name: 'Mineral Water', quantity: 2, price: 2.00, station: 'bar' }], totalAmount: 24.20, paymentMethod: PaymentMethod.cash, pax: 2, orderType: OrderType.dine_in, createdAt: days(1) },
    { id: 'txn-8', orderId: 'order-8', restaurantId: 'resto-2', tableId: 'table-p2', items: [{ name: 'Spaghetti Bolognese', quantity: 2, price: 15.50, station: 'kitchen' }], totalAmount: 34.10, paymentMethod: PaymentMethod.e_wallet, pax: 2, orderType: OrderType.dine_in, createdAt: days(2) },
  ];
  for (const txn of transactions) {
    await prisma.transaction.upsert({ where: { id: txn.id }, update: txn, create: txn });
  }
  console.log(`Seeded ${transactions.length} transactions`);

  console.log('Done!');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
