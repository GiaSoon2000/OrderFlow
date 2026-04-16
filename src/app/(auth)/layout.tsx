"use client";

import { useAuth } from "@/components/auth/auth-provider";
import { AdminNav } from "@/components/nav/admin-nav";
import { UserNav } from "@/components/nav/user-nav";
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarTrigger,
  SidebarInset,
} from "@/components/ui/sidebar";
import { UtensilsCrossed } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Skeleton } from "@/components/ui/skeleton";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.push("/");
    }
  }, [user, loading, router]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen w-full">
        <div className="hidden md:block border-r w-72">
          <div className="flex h-full max-h-screen flex-col gap-2 p-4">
              <Skeleton className="h-8 w-32" />
              <div className="flex-1 mt-4">
                  <Skeleton className="h-8 w-full mb-2" />
                  <Skeleton className="h-8 w-full mb-2" />
                  <Skeleton className="h-8 w-full" />
              </div>
          </div>
        </div>
        <div className="flex-1 p-8">
            <Skeleton className="h-10 w-48 mb-8" />
            <Skeleton className="w-full h-96" />
        </div>
    </div>
    );
  }

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader className="p-4">
          <div className="flex items-center gap-2">
            <div className="bg-primary text-primary-foreground p-2 rounded-lg">
              <UtensilsCrossed className="h-6 w-6" />
            </div>
            <h2 className="text-2xl font-bold tracking-tighter font-headline">
              OrderFlow
            </h2>
          </div>
        </SidebarHeader>
        <SidebarContent>
          <AdminNav user={user} />
        </SidebarContent>
      </Sidebar>
      <SidebarInset>
        <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
          <SidebarTrigger className="sm:hidden" />
          <div className="ml-auto flex items-center gap-4">
            <UserNav />
          </div>
        </header>
        <main className="flex flex-1 flex-col gap-4 p-4 sm:px-6 sm:py-0 md:gap-8">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
