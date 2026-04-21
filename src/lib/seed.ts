
import { config } from 'dotenv';
config({ path: '.env' });

import { initializeApp } from "firebase/app";
import { getFirestore, collection, doc, writeBatch } from "firebase/firestore";
import {
  users,
  countries,
  restaurants,
  menus,
  menuCategories,
  menuItems,
  qrTables,
  orders,
  printers,
  inventoryItems
} from './data';
import type { Order, MenuItem, InventoryItem, Transaction } from './types';

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID
};

if (!firebaseConfig.projectId) {
    console.error("Firebase project ID is not set. Have you created a .env file with your Firebase credentials?");
    process.exit(1);
}

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function seedCollection(collectionName: string, data: any[], batch: import("@firebase/firestore").WriteBatch) {
    console.log(`Preparing ${collectionName} for seeding...`);
    const collectionRef = collection(db, collectionName);
    data.forEach(item => {
        const docRef = doc(collectionRef, item.id);
        const { id, ...itemData } = item;
        batch.set(docRef, itemData);
    });
    console.log(`  - ${data.length} documents prepared for ${collectionName}.`);
}

async function main() {
    console.log('Starting smart database seed...');
    const batch = writeBatch(db);

    try {
        // --- 1. Prepare Basic Data ---
        await seedCollection('users', users, batch);
        await seedCollection('countries', countries, batch);
        await seedCollection('restaurants', restaurants, batch);
        await seedCollection('menus', menus, batch);
        await seedCollection('menuCategories', menuCategories, batch);
        await seedCollection('menuItems', menuItems, batch); // Now includes consumedItems
        await seedCollection('qrTables', qrTables, batch);
        await seedCollection('printers', printers, batch);
        await seedCollection('orders', orders, batch); // Seed all orders as-is for now

        // --- 2. Process Inventory and Transactions ---
        console.log('Preparing inventory and transactions for seeding...');
        const inventoryStockMap = new Map<string, InventoryItem>(inventoryItems.map(item => [item.id, { ...item }]));
        const menuItemRecipeMap = new Map<string, MenuItem>(menuItems.map(item => [item.name, item]));
        const transactionsToSeed: Omit<Transaction, 'id'>[] = [];

        const completedOrders = orders.filter(o => o.status === 'completed');
        console.log(`  - Found ${completedOrders.length} completed orders to process for inventory and transactions.`);

        for (const order of completedOrders) {
            // Create transaction
            transactionsToSeed.push({
                orderId: order.id,
                restaurantId: order.restaurantId,
                tableId: order.tableId,
                items: order.items,
                totalAmount: order.totalAmount,
                createdAt: order.createdAt,
                pax: order.pax,
                orderType: order.orderType,
                paymentMethod: 'card' // Default to 'card' for seed data
            });

            // Adjust inventory
            for (const orderItem of order.items) {
                const recipe = menuItemRecipeMap.get(orderItem.name)?.consumedItems;
                if (recipe) {
                    for (const ingredient of recipe) {
                        const stockItem = inventoryStockMap.get(ingredient.inventoryItemId);
                        if (stockItem) {
                            stockItem.stock -= ingredient.quantity * orderItem.quantity;
                        }
                    }
                }
            }
        }

        const finalInventory = Array.from(inventoryStockMap.values());
        await seedCollection('inventoryItems', finalInventory, batch);

        // Seed transactions without a predefined ID
        console.log(`Preparing ${transactionsToSeed.length} transactions for seeding...`);
        const transactionsCollectionRef = collection(db, 'transactions');
        transactionsToSeed.forEach(item => {
            const docRef = doc(transactionsCollectionRef); // Auto-generate ID
            batch.set(docRef, item);
        });
        
        // --- 3. Commit All Changes ---
        console.log('\nCommitting all data to Firestore...');
        await batch.commit();

        console.log('\n✅ Database seeding completed successfully!');
        process.exit(0);

    } catch (error: any) {
        console.error(`\n❌ Error seeding database:`);
        if (error.code === 'not-found' || (error.toString && error.toString().includes('NOT_FOUND'))) {
            console.error(
    `This 'NOT_FOUND' error usually means the script can't connect to your Firestore database. Here are the most common reasons:

    1.  **Firestore Database Not Created:** The database might not exist in your Firebase project yet.
        -   **Solution:** Go to your Firebase Console, navigate to the "Firestore Database" section, and click "Create database".
        
    2.  **Incorrect Project ID:** The Project ID in your .env file might be wrong.
        -   **Solution:** Double-check that NEXT_PUBLIC_FIREBASE_PROJECT_ID in your .env file matches the Project ID in your Firebase project settings.

    3.  **Security Rules:** Your database's security rules might be blocking unauthenticated access from a script.
        -   **Solution for Development:** When you create your database, choose "Start in test mode". This allows open access for 30 days, which is perfect for seeding. If you've already created it in "production mode", you can temporarily update your Rules tab in Firestore to allow writes:
        
            rules_version = '2';
            service cloud.firestore {
              match /databases/{database}/documents {
                match /{document=**} {
                  // WARNING: Allows all reads and writes. Use for seeding only.
                  allow read, write: if true; 
                }
              }
            }
    `
            );
        } else {
            console.error('An unexpected error occurred: ', error);
        }
        process.exit(1);
    }
}

main().catch(error => {
    console.error('An unexpected error occurred during seeding:', error);
    process.exit(1);
});
