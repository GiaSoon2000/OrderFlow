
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
    } catch (error: any) {
        console.error(`\n❌ Error seeding ${collectionName}:`);
        // The raw gRPC error code for NOT_FOUND is 5.
        // The Firebase JS SDK might wrap this as 'not-found'. We'll check for both.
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
