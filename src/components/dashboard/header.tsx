
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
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
  Search,
  LogOut,
  User,
  Settings,
  CreditCardIcon,
} from "lucide-react";
import { Input } from "../ui/input";
import { Logo } from "../icons/logo";
import { cn } from "@/lib/utils";
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged, signOut, User as FirebaseUser } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { useIsMobile } from "@/hooks/use-mobile";

interface UserProfile {
  fullName: string;
  email: string;
  role: string;
  photoURL?: string;
}

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ["SELLER", "AGENCY", "PROVIDER", "BUYER", "ADMIN", "accountant"] },
  { href: "/dashboard/vehicles", label: "Vehicles", icon: Car, roles: ["SELLER", "AGENCY"] },
  { href: "/dashboard/parts", label: "Parts", icon: Package, roles: ["SELLER", "AGENCY"] },
  { href: "/dashboard/services", label: "Services", icon: Wrench, roles: ["PROVIDER"] },
  { href: "/dashboard/users", label: "Manage Users", icon: Users, roles: ["AGENCY", "ADMIN"] },
  { href: "/dashboard/payments", label: "Payments", icon: CreditCard, roles: ["accountant"] },
];

export function DashboardHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const isMobile = useIsMobile();
  
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        const userDocRef = doc(db, "users", currentUser.uid);
        const userDoc = await getDoc(userDocRef);
        if (userDoc.exists()) {
          setUserProfile(userDoc.data() as UserProfile);
        }
      } else {
        setUser(null);
        setUserProfile(null);
        router.push("/login");
      }
    });
    return () => unsubscribe();
  }, [router, pathname]); // Rerun on pathname change to update profile photo

  const handleLogout = async () => {
    await signOut(auth);
    router.push("/login");
  };

  const userRole = userProfile?.role || "";
  const filteredNavItems = navItems.filter(item => item.roles.includes(userRole));
  const initials = userProfile?.fullName.split(' ').map(n => n[0]).join('') || "";

  const capitalize = (s: string) => {
    if (!s) return "";
    return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase().replace('_', ' ');
  }

  return (
    <header id="dashboard-header" className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b bg-background px-4 sm:px-6">
      <div id="header-left-section" className="flex items-center gap-4">
        <Link href="/dashboard" id="header-logo-link" className="flex items-center gap-2 font-semibold whitespace-nowrap">
          <Logo className="h-6 w-6" />
          <span className="font-headline hidden sm:inline-block">Go AutoMarket Pro</span>
        </Link>
        <nav id="header-nav" className="hidden md:flex items-center gap-5 text-sm lg:gap-6">
          {filteredNavItems.map(item => (
              <Link
                  key={item.href}
                  href={item.href}
                  id={`nav-link-${item.label.toLowerCase().replace(' ', '-')}`}
                  className={cn(
                      "transition-colors hover:text-foreground",
                      pathname === item.href ? "text-foreground" : "text-muted-foreground"
                  )}
              >
                  {item.label}
              </Link>
          ))}
        </nav>
      </div>
      <div id="header-right-section" className="flex flex-1 items-center justify-end gap-4">
        <form className="flex-1 sm:flex-initial max-w-xs ml-auto">
            <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                id="header-search-input"
                type="search"
                placeholder="Search products..."
                className="pl-8 w-full"
                />
            </div>
        </form>
         <div className="flex items-center gap-3">
          {!isMobile && userProfile && (
             <div className="text-right">
                <p className="text-sm font-semibold truncate">{userProfile.fullName}</p>
                <p className="text-xs text-muted-foreground truncate">{userProfile.email}</p>
             </div>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button id="user-menu-button" variant="ghost" className="relative h-10 w-10 rounded-full">
                <Avatar className="h-10 w-10">
                  <AvatarImage src={userProfile?.photoURL || `https://placehold.co/100x100.png`} alt={userProfile?.fullName} data-ai-hint="person avatar"/>
                  <AvatarFallback>{initials}</AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent id="user-menu-dropdown" className="w-56" align="end" forceMount>
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-1">
                  {isMobile && userProfile && (
                    <>
                      <p className="text-sm font-medium leading-none">{userProfile.fullName}</p>
                      <p className="text-xs leading-none text-muted-foreground">
                        {userProfile.email}
                      </p>
                    </>
                  )}
                   <p className="text-xs text-muted-foreground capitalize">
                     Role: {capitalize(userProfile?.role || '')}
                   </p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                 <DropdownMenuItem asChild>
                  <Link id="user-menu-profile-link" href="/dashboard/profile">
                    <User className="mr-2 h-4 w-4" />
                    <span>Profile</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem id="user-menu-billing-link">
                  <CreditCardIcon className="mr-2 h-4 w-4" />
                  <span>Billing</span>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link id="user-menu-settings-link" href="/dashboard/settings">
                    <Settings className="mr-2 h-4 w-4" />
                    <span>Settings</span>
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem id="user-menu-logout-button" onClick={handleLogout}>
                <LogOut className="mr-2 h-4 w-4" />
                <span>Logout</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
         </div>
      </div>
    </header>
  );
}
