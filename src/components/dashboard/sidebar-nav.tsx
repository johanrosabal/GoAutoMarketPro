"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Car,
  CreditCard,
  LayoutDashboard,
  Package,
  Users,
  Wrench,
} from "lucide-react";

import { Logo } from "@/components/icons/logo";
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  useSidebar,
} from "@/components/ui/sidebar";

// In a real app, you'd get the user's role from your auth context
const userRole = "agency";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ["seller", "agency", "service_provider", "accountant"] },
  { href: "/dashboard/vehicles", label: "Vehicles", icon: Car, roles: ["seller", "agency"] },
  { href: "/dashboard/parts", label: "Parts", icon: Package, roles: ["seller", "agency"] },
  { href: "/dashboard/services", label: "Services", icon: Wrench, roles: ["service_provider"] },
  { href: "/dashboard/users", label: "Manage Users", icon: Users, roles: ["agency"] },
  { href: "/dashboard/payments", label: "Payments", icon: CreditCard, roles: ["accountant"] },
];

export function SidebarNav() {
  const pathname = usePathname();
  const { state } = useSidebar();

  const filteredNavItems = navItems.filter(item => item.roles.includes(userRole));

  return (
    <SidebarContent>
      <SidebarHeader>
        <div className="flex items-center gap-2">
          <Logo className="size-7 text-primary" />
          <span
            className="text-lg font-semibold font-headline text-foreground transition-opacity duration-200 group-data-[collapsible=icon]:opacity-0"
          >
            Go AutoMarket Pro
          </span>
        </div>
      </SidebarHeader>
      <SidebarMenu>
        {filteredNavItems.map((item) => (
          <SidebarMenuItem key={item.href}>
            <Link href={item.href} legacyBehavior passHref>
              <SidebarMenuButton
                isActive={pathname === item.href}
                tooltip={{ children: item.label }}
              >
                <item.icon />
                <span>{item.label}</span>
              </SidebarMenuButton>
            </Link>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </SidebarContent>
  );
}
