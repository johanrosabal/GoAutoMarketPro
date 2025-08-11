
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
  Settings,
  Building,
  Anvil,
  Ticket,
  View,
  ShoppingCart,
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
import { useShoppingCart } from "@/hooks/use-shopping-cart";
import { Badge } from "../ui/badge";
import { MobileSidebar } from "./mobile-sidebar";

interface UserProfile {
  fullName: string;
  email: string;
  role: string;
  photoURL?: string;
}

export const mainNavItems = [
  { href: "/dashboard", label: "Panel de Control", icon: LayoutDashboard, roles: ["SELLER", "AGENCY", "PROVIDER", "BUYER", "ADMIN", "accountant"] },
  { href: "/dashboard/vehicles", label: "Vehículos", icon: Car, roles: ["SELLER", "AGENCY"] },
  { href: "/dashboard/parts", label: "Repuestos", icon: Package, roles: ["SELLER", "AGENCY"] },
  { href: "/dashboard/services", label: "Servicios", icon: Wrench, roles: ["PROVIDER"] },
  { href: "/dashboard/users", label: "Gestionar Usuarios", icon: Users, roles: ["AGENCY", "ADMIN"] },
  { href: "/dashboard/payments", label: "Pagos", icon: CreditCard, roles: ["accountant"] },
];

export const geographyNavItems = [
    { href: "/dashboard/countries", label: "Países", icon: Globe, roles: ["ADMIN"] },
    { href: "/dashboard/locations", label: "Ubicaciones", icon: MapPin, roles: ["ADMIN"] },
    { href: "/dashboard/location-levels", label: "Niveles de Ubicación", icon: Network, roles: ["ADMIN"] },
];

export const vehicleConfigNavItems = [
    { href: "/dashboard/brands", label: "Marcas", icon: Tag, roles: ["ADMIN"] },
    { href: "/dashboard/vehicle-type-categories", label: "Cat. Tipos de Vehículo", icon: FolderTree, roles: ["ADMIN"] },
    { href: "/dashboard/vehicle-types", label: "Tipos de Vehículo", icon: Shapes, roles: ["ADMIN"] },
    { href: "/dashboard/models", label: "Modelos", icon: Car, roles: ["ADMIN"] },
    { href: "/dashboard/general-features", label: "Características Generales", icon: Settings, roles: ["ADMIN"] },
    { href: "/dashboard/additional-features", label: "Características Adicionales", icon: ListPlus, roles: ["ADMIN"] },
    { href: "/dashboard/gallery-views", label: "Vistas de Galería", icon: View, roles: ["ADMIN"] },
    { href: "/dashboard/gallery-settings", label: "Asignación de Galería", icon: GalleryHorizontalEnd, roles: ["ADMIN"] },
];

export const listingConfigNavItems = [
    { href: "/dashboard/listing-types", label: "Tipos de Anuncio", icon: ClipboardList, roles: ["ADMIN"] },
    { href: "/dashboard/vehicle-conditions", label: "Condiciones de Vehículo", icon: HeartHandshake, roles: ["ADMIN"] },
    { href: "/dashboard/special-tags", label: "Etiquetas Especiales", icon: Ticket, roles: ["ADMIN"] },
    { href: "/dashboard/subscription-plans", label: "Planes de Suscripción", icon: Wallet, roles: ["ADMIN"] },
];

export const financeNavItems = [
    { href: "/dashboard/banks", label: "Bancos", icon: Landmark, roles: ["ADMIN"] },
    { href: "/dashboard/accounts", label: "Cuentas", icon: Wallet, roles: ["ADMIN"] },
    { href: "/dashboard/exchange-rates", label: "Tipos de Cambio", icon: CandlestickChart, roles: ["ADMIN"] },
];

interface NavMenuProps {
    triggerId: string;
    triggerText: string;
    items: {
        href: string;
        label: string;
        icon: React.ElementType;
    }[];
    pathname: string;
}

const NavMenu = ({ triggerId, triggerText, items, pathname }: NavMenuProps) => (
    <DropdownMenu>
        <DropdownMenuTrigger asChild>
            <Button variant="nav" id={triggerId}>
                <span>{triggerText}</span>
                <ChevronDown className="h-4 w-4" />
            </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
            {items.map(item => (
            <DropdownMenuItem key={item.href} asChild className={cn(pathname.startsWith(item.href) && "bg-accent")}>
                <Link href={item.href} id={`nav-link-${item.label.toLowerCase().replace(/[\s.]+/g, '-')}`}>
                <item.icon className="mr-2 h-4 w-4" />
                {item.label}
                </Link>
            </DropdownMenuItem>
            ))}
        </DropdownMenuContent>
    </DropdownMenu>
);


export function DashboardHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [siteName, setSiteName] = useState<string>("Go AutoMarket Pro");
  const { cartItems } = useShoppingCart();
  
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
  const canSeeAdminMenus = userRole === 'ADMIN';
  const filteredMainNavItems = mainNavItems.filter(item => item.roles.includes(userRole));
  
  const roleTranslations: { [key: string]: string } = {
    BUYER: "Comprador",
    SELLER: "Vendedor",
    AGENCY: "Agencia",
    PROVIDER: "Proveedor",
    ADMIN: "Administrador",
    accountant: "Contador"
  };

  const translateRole = (role: string) => {
    return roleTranslations[role] || role;
  }

  const handleGoToCheckout = () => {
    if(cartItems.length === 0) {
      router.push('/dashboard/vehicles');
      return;
    }
    const query = new URLSearchParams({ ids: cartItems.join(',') });
    router.push(`/dashboard/checkout?${query.toString()}`);
}

  return (
    <header id="dashboard-header" className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b bg-background px-4 sm:px-6">
      <div id="header-left-section" className="flex items-center gap-4">
        <MobileSidebar userRole={userRole} />
        <Link href="/dashboard" id="header-logo-link" className="flex items-center gap-2 font-semibold whitespace-nowrap">
           {logoUrl ? (
             <Image src={logoUrl} alt="Site Logo" width={32} height={32} className="h-8 w-8 object-contain" data-ai-hint="site logo"/>
           ) : (
             <Logo className="h-8 w-8" />
           )}
          <span className="font-headline hidden sm:inline-block">{siteName}</span>
        </Link>
        <nav id="header-nav" className="hidden md:flex items-center gap-1 text-sm">
          {filteredMainNavItems.map(item => (
              <Button asChild variant="nav" key={item.href}>
                <Link
                    href={item.href}
                    id={`nav-link-${item.label.toLowerCase().replace(' ', '-')}`}
                    className={cn(
                        "transition-colors",
                        pathname === item.href ? "text-foreground" : "text-muted-foreground"
                    )}
                >
                    {item.label}
                </Link>
              </Button>
          ))}
          {canSeeAdminMenus && (
            <>
              <NavMenu triggerId="geography-menu" triggerText="Geografía" items={geographyNavItems} pathname={pathname} />
              <NavMenu triggerId="vehicle-config-menu" triggerText="Config. Vehículos" items={vehicleConfigNavItems} pathname={pathname} />
              <NavMenu triggerId="listing-config-menu" triggerText="Config. Anuncios" items={listingConfigNavItems} pathname={pathname} />
              <NavMenu triggerId="finance-menu" triggerText="Finanzas" items={financeNavItems} pathname={pathname} />
            </>
          )}
        </nav>
      </div>
      <div id="header-right-section" className="flex flex-1 items-center justify-end gap-4">
         <div className="flex items-center gap-3 ml-auto">
            <Button variant="ghost" size="icon" className="relative" onClick={handleGoToCheckout}>
                <ShoppingCart className="h-5 w-5" />
                {cartItems.length > 0 && (
                    <Badge variant="destructive" className="absolute -top-1 -right-1 h-5 w-5 text-xs p-0 flex items-center justify-center">
                        {cartItems.length}
                    </Badge>
                )}
                <span className="sr-only">Carrito de Compras</span>
            </Button>
          {userProfile && (
             <div className="text-right hidden md:block">
                <p className="text-sm font-semibold truncate">{userProfile.fullName}</p>
                <p className="text-xs text-muted-foreground truncate">{translateRole(userProfile.role)}</p>
             </div>
          )}
          <UserNav />
          <ThemeToggle />
         </div>
      </div>
    </header>
  );
}
