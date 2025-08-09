
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  Car,
  CreditCard,
  LayoutDashboard,
  Package,
  Users,
  Wrench,
  Globe,
  Landmark,
  Wallet,
  Tag,
  Shapes,
  ChevronDown,
  ListPlus,
  GalleryHorizontalEnd,
  FolderTree,
  MapPin,
  Network,
  CandlestickChart,
  ClipboardList,
  HeartHandshake,
} from "lucide-react";
import { Logo } from "@/components/icons/logo";
import { cn } from "@/lib/utils";
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged, User as FirebaseUser } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { UserNav } from "@/components/shared/user-nav";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "../shared/theme-toggle";

interface UserProfile {
  fullName: string;
  email: string;
  role: string;
  photoURL?: string;
}

const mainNavItems = [
  { href: "/dashboard", label: "Panel de Control", icon: LayoutDashboard, roles: ["SELLER", "AGENCY", "PROVIDER", "BUYER", "ADMIN", "accountant"] },
  { href: "/dashboard/vehicles", label: "Vehículos", icon: Car, roles: ["SELLER", "AGENCY"] },
  { href: "/dashboard/parts", label: "Repuestos", icon: Package, roles: ["SELLER", "AGENCY"] },
  { href: "/dashboard/services", label: "Servicios", icon: Wrench, roles: ["PROVIDER"] },
  { href: "/dashboard/users", label: "Gestionar Usuarios", icon: Users, roles: ["AGENCY", "ADMIN"] },
  { href: "/dashboard/payments", label: "Pagos", icon: CreditCard, roles: ["accountant"] },
];

const managementNavItems = [
  { href: "/dashboard/countries", label: "Países", icon: Globe, roles: ["ADMIN"] },
  { href: "/dashboard/locations", label: "Ubicaciones", icon: MapPin, roles: ["ADMIN"] },
  { href: "/dashboard/location-levels", label: "Niveles de Ubicación", icon: Network, roles: ["ADMIN"] },
  { href: "/dashboard/banks", label: "Bancos", icon: Landmark, roles: ["ADMIN"] },
  { href: "/dashboard/accounts", label: "Cuentas", icon: Wallet, roles: ["ADMIN"] },
  { href: "/dashboard/exchange-rates", label: "Tipos de Cambio", icon: CandlestickChart, roles: ["ADMIN"] },
  { href: "/dashboard/brands", label: "Marcas", icon: Tag, roles: ["ADMIN"] },
  { href: "/dashboard/vehicle-type-categories", label: "Cat. Tipos de Vehículo", icon: FolderTree, roles: ["ADMIN"] },
  { href: "/dashboard/vehicle-types", label: "Tipos de Vehículo", icon: Shapes, roles: ["ADMIN"] },
  { href: "/dashboard/models", label: "Modelos", icon: Car, roles: ["ADMIN"] },
  { href: "/dashboard/listing-types", label: "Tipos de Anuncio", icon: ClipboardList, roles: ["ADMIN"] },
  { href: "/dashboard/vehicle-conditions", label: "Condiciones de Vehículo", icon: HeartHandshake, roles: ["ADMIN"] },
  { href: "/dashboard/special-tags", label: "Etiquetas Especiales", icon: Tag, roles: ["ADMIN"] },
  { href: "/dashboard/subscription-plans", label: "Planes de Suscripción", icon: Wallet, roles: ["ADMIN"] },
  { href: "/dashboard/general-features", label: "Características Generales", icon: Shapes, roles: ["ADMIN"] },
  { href: "/dashboard/additional-features", label: "Características Adicionales", icon: ListPlus, roles: ["ADMIN"] },
  { href: "/dashboard/gallery-settings", label: "Configuración de Galería", icon: GalleryHorizontalEnd, roles: ["ADMIN"] },
];

export function DashboardHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [siteName, setSiteName] = useState<string>("Go AutoMarket Pro");
  
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        // Fetch user profile
        const userDocRef = doc(db, "users", currentUser.uid);
        const userDoc = await getDoc(userDocRef);
        if (userDoc.exists()) {
          setUserProfile(userDoc.data() as UserProfile);
        }
        
        // Fetch site settings
        const settingsDocRef = doc(db, "settings", "site_config");
        const settingsDoc = await getDoc(settingsDocRef);
        if (settingsDoc.exists()) {
            const settingsData = settingsDoc.data();
            if(settingsData.logoUrl) {
                setLogoUrl(settingsData.logoUrl);
            }
            if(settingsData.siteName) {
                setSiteName(settingsData.siteName)
            }
        }

      } else {
        setUser(null);
        setUserProfile(null);
        router.push("/login");
      }
    });
    return () => unsubscribe();
  }, [router]);

  const userRole = userProfile?.role || "";
  const filteredMainNavItems = mainNavItems.filter(item => item.roles.includes(userRole));
  const filteredManagementNavItems = managementNavItems.filter(item => item.roles.includes(userRole)).sort((a, b) => a.label.localeCompare(b.label));
  
  const capitalize = (s: string) => {
    if (!s) return "";
    return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase().replace('_', ' ');
  }

  return (
    <header id="dashboard-header" className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b bg-background px-4 sm:px-6">
      <div id="header-left-section" className="flex items-center gap-4">
        <Link href="/dashboard" id="header-logo-link" className="flex items-center gap-2 font-semibold whitespace-nowrap">
           {logoUrl ? (
             <Image src={logoUrl} alt="Site Logo" width={32} height={32} className="h-8 w-8 object-contain" data-ai-hint="site logo"/>
           ) : (
             <Logo className="h-8 w-8" />
           )}
          <span className="font-headline hidden sm:inline-block">{siteName}</span>
        </Link>
        <nav id="header-nav" className="hidden md:flex items-center gap-5 text-sm lg:gap-6">
          {filteredMainNavItems.map(item => (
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
          {filteredManagementNavItems.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="nav" id="management-dropdown-trigger">
                  <span>Gestión</span>
                  <ChevronDown className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                {filteredManagementNavItems.map(item => (
                  <DropdownMenuItem key={item.href} asChild className={cn(pathname === item.href && "bg-accent")}>
                    <Link href={item.href} id={`nav-link-${item.label.toLowerCase().replace(/[\s.]+/g, '-')}`}>
                      <item.icon className="mr-2 h-4 w-4" />
                      {item.label}
                    </Link>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </nav>
      </div>
      <div id="header-right-section" className="flex flex-1 items-center justify-end gap-4">
         <div className="flex items-center gap-3 ml-auto">
            <ThemeToggle />
          {userProfile && (
             <div className="text-right hidden md:block">
                <p className="text-sm font-semibold truncate">{userProfile.fullName}</p>
                <p className="text-xs text-muted-foreground truncate">{capitalize(userProfile.role)}</p>
             </div>
          )}
          <UserNav />
         </div>
      </div>
    </header>
  );
}
