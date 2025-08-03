
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Menu, Search } from "lucide-react";
import { Logo } from "@/components/icons/logo";
import { db, auth } from "@/lib/firebase";
import { doc, getDoc } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { UserNav } from "../shared/user-nav";

export function PublicHeader() {
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [siteName, setSiteName] = useState<string>("Go AutoMarket Pro");
  const [user, setUser] = useState(false);
  
  useEffect(() => {
    async function fetchSiteSettings() {
      try {
        const settingsDocRef = doc(db, "settings", "site_config");
        const settingsDoc = await getDoc(settingsDocRef);
        if (settingsDoc.exists()) {
          const settingsData = settingsDoc.data();
          if (settingsData.logoUrl) {
            setLogoUrl(settingsData.logoUrl);
          }
          if (settingsData.siteName) {
            setSiteName(settingsData.siteName);
          }
        }
      } catch (error) {
        console.error("Could not fetch site settings for public header:", error);
      }
    }
    
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
        setUser(!!currentUser);
    });

    fetchSiteSettings();

    return () => unsubscribe();
  }, []);

  return (
    <header id="public-header" className="sticky top-0 z-40 w-full border-b bg-background">
      <div className="container flex h-16 items-center justify-between">
        <Link href="/" id="logo-link-public" className="flex items-center gap-2">
          {logoUrl ? (
            <Image src={logoUrl} alt="Site Logo" width={32} height={32} className="h-8 w-8" data-ai-hint="site logo"/>
          ) : (
            <Logo className="h-8 w-8" />
          )}
          <span className="font-bold font-headline hidden sm:inline-block">
            {siteName}
          </span>
        </Link>
        <nav className="hidden md:flex items-center space-x-6 text-sm font-medium">
          <Link href="/#features" className="transition-colors hover:text-primary">
            Features
          </Link>
          <Link href="/#pricing" className="transition-colors hover:text-primary">
            Pricing
          </Link>
          <Link href="/documentation" className="transition-colors hover:text-primary">
            Documentation
          </Link>
        </nav>
        <div className="flex items-center gap-4">
          <div className="hidden md:flex items-center gap-4">
            {user ? (
                <>
                  <Button asChild>
                    <Link href="/dashboard">Dashboard</Link>
                  </Button>
                  <UserNav />
                </>
            ) : (
              <>
                <Button variant="ghost" asChild>
                    <Link href="/login">Login</Link>
                </Button>
                <Button asChild>
                    <Link href="/register">Sign Up</Link>
                </Button>
              </>
            )}
          </div>
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="md:hidden">
                <Menu className="h-5 w-5" />
                <span className="sr-only">Toggle Menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="right">
              <div className="grid gap-6 text-lg font-medium">
                <Link href="/" className="flex items-center gap-2">
                   {logoUrl ? (
                        <Image src={logoUrl} alt="Site Logo" width={24} height={24} className="h-6 w-6" data-ai-hint="site logo"/>
                    ) : (
                        <Logo className="h-6 w-6" />
                    )}
                  <span className="font-bold">{siteName}</span>
                </Link>
                <Link href="/#features" className="hover:text-primary">
                  Features
                </Link>
                <Link href="/#pricing" className="hover:text-primary">
                  Pricing
                </Link>
                <Link href="/documentation" className="hover:text-primary">
                  Documentation
                </Link>
                 <hr />
                {user ? (
                   <Button asChild>
                    <Link href="/dashboard">Go to Dashboard</Link>
                  </Button>
                ) : (
                    <div className="grid gap-4">
                        <Button variant="ghost" asChild>
                            <Link href="/login">Login</Link>
                        </Button>
                        <Button asChild>
                            <Link href="/register">Sign Up</Link>
                        </Button>
                    </div>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
