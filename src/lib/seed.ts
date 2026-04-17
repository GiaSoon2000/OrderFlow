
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

async function seedCollection(collectionName: string, data: any[]) {
    try {
        const collectionRef = collection(db, collectionName);
        const batch = writeBatch(db);

        console.log(`Seeding ${collectionName}...`);

        data.forEach(item => {
            const docRef = doc(collectionRef, item.id);
            const { id, ...itemData } = item;
            batch.set(docRef, itemData);
        });

        await batch.commit();
        console.log(`✅ ${collectionName} collection seeded successfully with ${data.length} documents.`);
    } catch (error) {
        console.error(`Error seeding ${collectionName}:`, error);
        process.exit(1);
    }
}

async function main() {
    console.log('Starting database seed...');

    await seedCollection('users', users);
    await seedCollection('countries', countries);
    await seedCollection('restaurants', restaurants);
    await seedCollection('menus', menus);
    await seedCollection('menuCategories', menuCategories);
    await seedCollection('menuItems', menuItems);
    await seedCollection('qrTables', qrTables);
    await seedCollection('orders', orders);
    await seedCollection('printers', printers);
    await seedCollection('inventoryItems', inventoryItems);

    console.log('\nDatabase seeding completed!');
    process.exit(0);
}

main().catch(error => {
    console.error('An unexpected error occurred during seeding:', error);
    process.exit(1);
});
