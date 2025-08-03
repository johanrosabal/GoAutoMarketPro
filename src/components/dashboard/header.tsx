"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Car,
  CreditCard,
  LayoutDashboard,
  Package,
  Users,
  Wrench,
  Search
} from "lucide-react";
import { Input } from "../ui/input";
import { Logo } from "../icons/logo";
import { cn } from "@/lib/utils";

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

export function DashboardHeader() {
  const pathname = usePathname();
  const filteredNavItems = navItems.filter(item => item.roles.includes(userRole));

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b bg-background px-4 sm:px-6">
      <div className="flex items-center gap-x-4">
        <Link href="/dashboard" className="flex items-center gap-2 font-semibold">
          <Logo className="h-6 w-6" />
          <span className="font-headline hidden sm:inline-block">Go AutoMarket Pro</span>
        </Link>
        <nav className="flex-col gap-6 text-lg font-medium md:flex md:flex-row md:items-center md:gap-5 md:text-sm lg:gap-6">
          {filteredNavItems.map(item => (
              <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                      "transition-colors hover:text-foreground hidden md:inline-block",
                      pathname === item.href ? "text-foreground" : "text-muted-foreground"
                  )}
              >
                  {item.label}
              </Link>
          ))}
        </nav>
      </div>
      <div className="flex w-full items-center gap-4 md:ml-auto md:gap-2 lg:gap-4">
        <form className="ml-auto flex-1 sm:flex-initial">
            <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                type="search"
                placeholder="Search products..."
                className="pl-8 sm:w-[300px] md:w-[200px] lg:w-[300px]"
                />
            </div>
        </form>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="relative h-8 w-8 rounded-full">
              <Avatar className="h-9 w-9">
                <AvatarImage src="https://placehold.co/100x100" alt="@shadcn" data-ai-hint="person avatar"/>
                <AvatarFallback>JD</AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-56" align="end" forceMount>
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium leading-none">John Doe</p>
                <p className="text-xs leading-none text-muted-foreground">
                  john.doe@example.com
                </p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem>Profile</DropdownMenuItem>
              <DropdownMenuItem>Billing</DropdownMenuItem>
              <DropdownMenuItem>Settings</DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/">Logout</Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
