
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { Timestamp } from "firebase/firestore";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Helper to convert Firestore Timestamps to JS Dates, handling server-side vs client-side objects
export function firebaseToDate(timestamp: any): Date {
  if (!timestamp) {
    // Return a fallback date for missing timestamps to prevent crashes
    // This makes data issues visible without breaking the app.
    return new Date(0);
  }
  if (timestamp instanceof Timestamp) {
    return timestamp.toDate();
  }
  // This handles the case where the data might already be a JS Date or a string
  const date = new Date(timestamp);
  // Check if the date is valid, if not, return fallback
  if (isNaN(date.getTime())) {
    return new Date(0);
  }
  return date;
}
