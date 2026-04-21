export type UserRole = "WorldAdmin" | "CountryAdmin" | "RestaurantAdmin";

export interface User {
  id: string;
  email: string;
  role: UserRole;
  countryId?: string;
  restaurantId?: string;
}

export interface Country {
  id: string;
  name: string;
  status: "active" | "inactive";
}

export interface Restaurant {
  id:string;
  name: string;
  countryId: string;
  address: string;
  status: "active" | "inactive";
  stripeAccountId: string;
  createdAt: Date;
}

export interface Menu {
  id: string;
  restaurantId: string;
  name: string;
}

export interface MenuCategory {
  id: string;
  menuId: string;
  name: string;
  sortOrder: number;
}

export interface MenuItem {
  id: string;
  categoryId: string;
  name:string;
  description: string;
  price: number;
  imageUrl: string;
  available: boolean;
  imageHint: string;
  station: "kitchen" | "bar";
  consumedItems?: { inventoryItemId: string; quantity: number }[];
}

export interface QRTable {
  id: string;
  restaurantId: string;
  tableName: string;
  qrUrl: string;
  status: "active" | "inactive";
}

export type OrderStatus = "new" | "accepted" | "preparing" | "ready" | "completed" | "cancelled";
export type PaymentStatus = "pending" | "paid" | "failed";
export type OrderType = "dine-in" | "take-away";

export interface OrderItem {
  name: string;
  quantity: number;
  price: number;
  station: "kitchen" | "bar";
}

export interface Order {
  id: string;
  restaurantId: string;
  tableId: string;
  items: OrderItem[];
  totalAmount: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  createdAt: Date;
  pax: number;
  orderType: OrderType;
}

export type PaymentMethod = 'cash' | 'card' | 'e-wallet';

export interface Transaction {
  id: string; // The transaction ID
  orderId: string; // The original order ID
  restaurantId: string;
  tableId: string;
  items: OrderItem[];
  totalAmount: number;
  createdAt: Date;
  pax: number;
  orderType: OrderType;
  paymentMethod: PaymentMethod;
}


export interface Printer {
  id: string;
  restaurantId: string;
  name: string;
  ipAddress: string;
  station: "kitchen" | "bar" | "cashier";
  status: "online" | "offline";
}

export interface InventoryItem {
  id: string;
  restaurantId: string;
  name: string;
  stock: number;
  unit: 'kg' | 'liters' | 'units';
  reorderLevel: number;
  supplier: string;
}
