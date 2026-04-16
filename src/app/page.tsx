"use client";

import { useAuth } from "@/components/auth/auth-provider";
import { LoginForm } from "@/components/auth/login-form";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { UtensilsCrossed } from "lucide-react";

export default function Home() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) {
      switch (user.role) {
        case "WorldAdmin":
          router.push("/world-admin");
          break;
        case "CountryAdmin":
          router.push("/country-admin");
          break;
        case "RestaurantAdmin":
          router.push("/restaurant-admin");
          break;
        default:
          router.push("/");
      }
    }
  }, [user, loading, router]);

  if (loading || user) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <div className="animate-pulse">
          <UtensilsCrossed className="h-16 w-16 text-primary" />
        </div>
      </div>
    );
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8 bg-background">
      <div className="flex flex-col items-center gap-4 mb-8">
        <div className="bg-primary text-primary-foreground p-3 rounded-lg">
          <UtensilsCrossed className="h-10 w-10" />
        </div>
        <h1 className="text-4xl font-bold tracking-tighter text-center font-headline">
          Welcome to OrderFlow
        </h1>
        <p className="text-muted-foreground text-center max-w-sm">
          The all-in-one solution for managing your restaurant empire.
        </p>
      </div>
      <LoginForm />
    </main>
  );
}
