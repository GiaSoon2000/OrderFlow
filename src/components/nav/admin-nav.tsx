"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Globe,
  LayoutDashboard,
  Building,
  UtensilsCrossed,
  QrCode,
  Printer,
  ClipboardList,
  History,
  Archive,
} from "lucide-react";

import { cn } from "@/lib/utils";
import type { User } from "@/lib/types";

interface NavLink {
  href: string;
  label: string;
  icon: React.ElementType;
}

const worldAdminLinks: NavLink[] = [
  { href: "/world-admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/world-admin/countries", label: "Countries", icon: Globe },
  { href: "/world-admin/admins", label: "Admins", icon: Building },
];

const countryAdminLinks: NavLink[] = [
  { href: "/country-admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/country-admin/restaurants", label: "Restaurants", icon: Building },
  { href: "/country-admin/admins", label: "Admins", icon: Building },
];

const restaurantAdminLinks: NavLink[] = [
  { href: "/restaurant-admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/restaurant-admin/orders", label: "Live Orders", icon: ClipboardList },
  { href: "/restaurant-admin/transactions", label: "Transaction History", icon: History },
  { href: "/restaurant-admin/menu", label: "Menu", icon: UtensilsCrossed },
  { href: "/restaurant-admin/inventory", label: "Inventory", icon: Archive },
  { href: "/restaurant-admin/qr", label: "QR Codes", icon: QrCode },
  { href: "/restaurant-admin/printers", label: "Printers", icon: Printer },
];

const getNavLinks = (role: User["role"]): NavLink[] => {
  switch (role) {
    case "WorldAdmin":
      return worldAdminLinks;
    case "CountryAdmin":
      return countryAdminLinks;
    case "RestaurantAdmin":
      return restaurantAdminLinks;
    default:
      return [];
  }
};

export function AdminNav({ user }: { user: User }) {
  const pathname = usePathname();
  const navLinks = getNavLinks(user.role);

  return (
    <nav className="grid items-start px-2 text-sm font-medium lg:px-4">
      {navLinks.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          className={cn(
            "flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary",
            pathname === href && "bg-muted text-primary"
          )}
        >
          <Icon className="h-4 w-4" />
          {label}
        </Link>
      ))}
    </nav>
  );
}
