
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/icons/logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Menu, Car, Wrench, PackageSearch } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { ThemeToggle } from "../shared/theme-toggle";


const navItems = [
  { href: "/#vehicles", label: "Vehículos", icon: Car },
  { href: "/#parts", label: "Repuestos", icon: PackageSearch },
  { href: "/#services", label: "Servicios", icon: Wrench },
  { href: "/documentation", label: "Documentación", icon: Wrench },
];

export function PublicHeader() {
  const pathname = usePathname();
  const isMobile = useIsMobile();
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [siteName, setSiteName] = useState<string>("Go AutoMarket Pro");
  
  useEffect(() => {
    async function fetchSiteSettings() {
      try {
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
      } catch (error) {
        console.error("Could not fetch site settings for public header:", error);
      }
    }
    fetchSiteSettings();
  }, []);

  const DesktopNav = () => (
    <nav id="desktop-nav" className="hidden md:flex items-center gap-6 text-sm">
      {navItems.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={cn(
            "transition-colors hover:text-foreground/80",
            pathname === item.href ? "text-foreground" : "text-foreground/60"
          )}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );

  const MobileNav = () => (
     <Sheet>
        <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="md:hidden">
                <Menu className="h-6 w-6" />
                <span className="sr-only">Abrir menú</span>
            </Button>
        </SheetTrigger>
        <SheetContent side="left">
             <div className="flex items-center mb-6">
                {logoUrl ? (
                    <Image src={logoUrl} alt="Site Logo" width={24} height={24} className="h-6 w-6 object-contain" data-ai-hint="site logo"/>
                ) : (
                    <Logo className="h-6 w-6" />
                )}
                <span className="font-bold text-lg ml-2">{siteName}</span>
             </div>
            <nav id="mobile-nav" className="flex flex-col gap-4">
            {navItems.map((item) => (
                <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary"
                >
                <item.icon className="h-5 w-5" />
                {item.label}
                </Link>
            ))}
            </nav>
        </SheetContent>
     </Sheet>
  );

  return (
    <header id="public-header" className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur-sm">
      <div id="public-header-container" className="container flex h-16 max-w-screen-2xl items-center">
        <div id="public-header-left" className="mr-4 flex">
          <Link href="/" className="flex items-center space-x-2">
            {logoUrl ? (
                <Image src={logoUrl} alt="Site Logo" width={32} height={32} className="h-8 w-8 object-contain" data-ai-hint="site logo"/>
            ) : (
                <Logo className="h-8 w-8" />
            )}
            <span className="font-bold hidden sm:inline-block font-headline">{siteName}</span>
          </Link>
        </div>
        <div id="public-header-center" className="flex flex-1 items-center justify-start space-x-6">
            <DesktopNav />
        </div>
        <div id="public-header-right" className="flex flex-1 items-center justify-end space-x-4">
            <ThemeToggle />
            <Button asChild>
                <Link href="/login">Iniciar Sesión</Link>
            </Button>
            <MobileNav />
        </div>
      </div>
    </header>
  );
}
