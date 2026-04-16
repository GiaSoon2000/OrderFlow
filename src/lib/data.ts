import type { User, Country, Restaurant, Menu, MenuCategory, MenuItem, QRTable, Order, Printer } from './types';
import { PlaceHolderImages } from './placeholder-images';

const getImage = (id: string) => PlaceHolderImages.find(img => img.id === id) || PlaceHolderImages[0];

export const users: User[] = [
  { id: 'user-world-admin', email: 'world@admin.com', role: 'WorldAdmin' },
  { id: 'user-country-admin-us', email: 'usa@admin.com', role: 'CountryAdmin', countryId: 'country-us' },
  { id: 'user-country-admin-ca', email: 'canada@admin.com', role: 'CountryAdmin', countryId: 'country-ca' },
  { id: 'user-resto-admin-1', email: 'burger@admin.com', role: 'RestaurantAdmin', restaurantId: 'resto-1', countryId: 'country-us' },
  { id: 'user-resto-admin-2', email: 'pizza@admin.com', role: 'RestaurantAdmin', restaurantId: 'resto-2', countryId: 'country-us' },
];

export const countries: Country[] = [
  { id: 'country-us', name: 'United States', status: 'active' },
  { id: 'country-ca', name: 'Canada', status: 'active' },
  { id: 'country-mx', name: 'Mexico', status: 'inactive' },
  { id: 'country-gb', name: 'United Kingdom', status: 'active' },
];

export const restaurants: Restaurant[] = [
  { id: 'resto-1', name: 'Burger Palace', countryId: 'country-us', address: '123 Main St, Anytown, USA', status: 'active', stripeAccountId: 'acct_123', createdAt: new Date('2023-01-15') },
  { id: 'resto-2', name: 'Pizza Heaven', countryId: 'country-us', address: '456 Oak Ave, Anytown, USA', status: 'active', stripeAccountId: 'acct_456', createdAt: new Date('2023-02-20') },
  { id: 'resto-3', name: 'Sushi World', countryId: 'country-ca', address: '789 Maple Rd, Toronto, CA', status: 'active', stripeAccountId: 'acct_789', createdAt: new Date('2023-03-10') },
  { id: 'resto-4', name: 'Taco Town', countryId: 'country-ca', address: '101 Pine Ln, Vancouver, CA', status: 'inactive', stripeAccountId: 'acct_101', createdAt: new Date('2023-04-05') },
];

export const menus: Menu[] = [
  { id: 'menu-1', restaurantId: 'resto-1', name: 'Main Menu' },
  { id: 'menu-2', restaurantId: 'resto-2', name: 'Lunch & Dinner' },
  { id: 'menu-3', restaurantId: 'resto-3', name: 'All Day Menu' },
];

export const menuCategories: MenuCategory[] = [
  { id: 'cat-1-burgers', menuId: 'menu-1', name: 'Burgers', sortOrder: 1 },
  { id: 'cat-1-sides', menuId: 'menu-1', name: 'Sides', sortOrder: 2 },
  { id: 'cat-1-drinks', menuId: 'menu-1', name: 'Drinks', sortOrder: 3 },
  { id: 'cat-2-pizzas', menuId: 'menu-2', name: 'Pizzas', sortOrder: 1 },
  { id: 'cat-2-pastas', menuId: 'menu-2', name: 'Pastas', sortOrder: 2 },
  { id: 'cat-2-desserts', menuId: 'menu-2', name: 'Desserts', sortOrder: 3 },
];

const burgerImg = getImage('item-burger');
const pizzaImg = getImage('item-pizza');
const saladImg = getImage('item-salad');
const sushiImg = getImage('item-sushi');
const pastaImg = getImage('item-pasta');
const cocktailImg = getImage('item-cocktail');
const dessertImg = getImage('item-dessert');

export const menuItems: MenuItem[] = [
  { id: 'item-1', categoryId: 'cat-1-burgers', name: 'Classic Burger', description: 'A juicy beef patty with lettuce, tomato, and our special sauce.', price: 12.99, imageUrl: burgerImg.imageUrl, imageHint: burgerImg.imageHint, available: true, station: 'kitchen' },
  { id: 'item-2', categoryId: 'cat-1-burgers', name: 'Cheese Burger', description: 'Our classic burger with a slice of American cheese.', price: 13.99, imageUrl: burgerImg.imageUrl, imageHint: burgerImg.imageHint, available: true, station: 'kitchen' },
  { id: 'item-3', categoryId: 'cat-1-sides', name: 'French Fries', description: 'Crispy golden french fries.', price: 4.99, imageUrl: 'https://picsum.photos/seed/fries/600/400', imageHint: "french fries", available: true, station: 'kitchen' },
  { id: 'item-4', categoryId: 'cat-1-drinks', name: 'Cola', description: 'A refreshing can of cola.', price: 2.50, imageUrl: cocktailImg.imageUrl, imageHint: cocktailImg.imageHint, available: true, station: 'bar' },
  { id: 'item-5', categoryId: 'cat-2-pizzas', name: 'Pepperoni Pizza', description: 'Classic pizza with spicy pepperoni and mozzarella.', price: 18.00, imageUrl: pizzaImg.imageUrl, imageHint: pizzaImg.imageHint, available: true, station: 'kitchen' },
  { id: 'item-6', categoryId: 'cat-2-pizzas', name: 'Margherita Pizza', description: 'Simple and delicious with fresh tomatoes and basil.', price: 16.00, imageUrl: pizzaImg.imageUrl, imageHint: pizzaImg.imageHint, available: false, station: 'kitchen' },
  { id: 'item-7', categoryId: 'cat-2-pastas', name: 'Spaghetti Bolognese', description: 'A rich and hearty meat sauce over spaghetti.', price: 15.50, imageUrl: pastaImg.imageUrl, imageHint: pastaImg.imageHint, available: true, station: 'kitchen' },
  { id: 'item-8', categoryId: 'cat-2-desserts', name: 'Tiramisu', description: 'Classic Italian coffee-flavored dessert.', price: 7.00, imageUrl: dessertImg.imageUrl, imageHint: dessertImg.imageHint, available: true, station: 'dessert' },
];

export const qrTables: QRTable[] = [
    { id: 'table-1', restaurantId: 'resto-1', tableName: 'Table 1', qrUrl: '', status: 'active' },
    { id: 'table-2', restaurantId: 'resto-1', tableName: 'Table 2', qrUrl: '', status: 'active' },
    { id: 'table-3', restaurantId: 'resto-1', tableName: 'Table 3', qrUrl: '', status: 'active' },
    { id: 'table-4', restaurantId: 'resto-1', tableName: 'Table 4', qrUrl: '', status: 'active' },
    { id: 'table-5', restaurantId: 'resto-1', tableName: 'Table 5', qrUrl: '', status: 'active' },
    { id: 'table-6', restaurantId: 'resto-1', tableName: 'Patio 1', qrUrl: '', status: 'active' },
    { id: 'table-7', restaurantId: 'resto-1', tableName: 'Patio 2', qrUrl: '', status: 'inactive' },
    { id: 'table-8', restaurantId: 'resto-1', tableName: 'Bar Seat 1', qrUrl: '', status: 'active' },
    { id: 'table-9', restaurantId: 'resto-1', tableName: 'Bar Seat 2', qrUrl: '', status: 'active' },
    { id: 'table-10', restaurantId: 'resto-1', tableName: 'VIP Booth', qrUrl: '', status: 'active' },
  ];
  
export const orders: Order[] = [
  { id: 'order-1', restaurantId: 'resto-1', tableId: 'table-1', items: [{ name: 'Classic Burger', quantity: 2, price: 12.99, station: 'kitchen' }, { name: 'French Fries', quantity: 1, price: 4.99, station: 'kitchen' }], totalAmount: 30.97, status: 'new', paymentStatus: 'paid', createdAt: new Date(Date.now() - 2 * 60 * 1000), pax: 2, orderType: 'dine-in' },
  { id: 'order-2', restaurantId: 'resto-1', tableId: 'table-2', items: [{ name: 'Cheese Burger', quantity: 1, price: 13.99, station: 'kitchen' }], totalAmount: 13.99, status: 'accepted', paymentStatus: 'paid', createdAt: new Date(Date.now() - 5 * 60 * 1000), pax: 1, orderType: 'dine-in' },
  { id: 'order-3', restaurantId: 'resto-1', tableId: 'table-1', items: [{ name: 'Cola', quantity: 4, price: 2.50, station: 'bar' }], totalAmount: 10.00, status: 'preparing', paymentStatus: 'paid', createdAt: new Date(Date.now() - 8 * 60 * 1000), pax: 4, orderType: 'dine-in' },
  { id: 'order-4', restaurantId: 'resto-1', tableId: 'table-2', items: [{ name: 'Classic Burger', quantity: 1, price: 12.99, station: 'kitchen' }], totalAmount: 12.99, status: 'ready', paymentStatus: 'paid', createdAt: new Date(Date.now() - 12 * 60 * 1000), pax: 1, orderType: 'take-away' },
  { id: 'order-5', restaurantId: 'resto-1', tableId: 'table-1', items: [{ name: 'Cheese Burger', quantity: 2, price: 13.99, station: 'kitchen' }, { name: 'Cola', quantity: 2, price: 2.50, station: 'bar' }], totalAmount: 32.98, status: 'completed', paymentStatus: 'paid', createdAt: new Date(Date.now() - 20 * 60 * 1000), pax: 2, orderType: 'dine-in' },
  { id: 'order-6', restaurantId: 'resto-1', tableId: 'table-1', items: [{ name: 'French Fries', quantity: 1, price: 4.99, station: 'kitchen' }], totalAmount: 4.99, status: 'cancelled', paymentStatus: 'pending', createdAt: new Date(Date.now() - 30 * 60 * 1000), pax: 1, orderType: 'dine-in' },
];

export const printers: Printer[] = [
    { id: 'printer-1', restaurantId: 'resto-1', name: 'Kitchen Printer', ipAddress: '192.168.1.100', station: 'kitchen', status: 'online' },
    { id: 'printer-2', restaurantId: 'resto-1', name: 'Bar Printer', ipAddress: '192.168.1.101', station: 'bar', status: 'online' },
    { id: 'printer-3', restaurantId: 'resto-1', name: 'Dessert Station', ipAddress: '192.168.1.102', station: 'dessert', status: 'offline' },
    { id: 'printer-4', restaurantId: 'resto-1', name: 'Cashier Receipt Printer', ipAddress: '192.168.1.103', station: 'cashier', status: 'online' },
];
