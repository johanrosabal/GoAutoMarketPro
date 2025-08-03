
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/icons/logo";
import { db } from "@/lib/firebase";
import { doc, getDoc } from "firebase/firestore";


export function PublicHeader() {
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

    return (
        <header id="public-header" className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
            <div className="container flex h-16 items-center justify-between">
                <Link href="/" id="public-header-logo-link" className="flex items-center space-x-2">
                    {logoUrl ? (
                        <Image src={logoUrl} alt="Site Logo" width={32} height={32} className="h-8 w-8 object-contain" data-ai-hint="site logo" />
                    ) : (
                        <Logo className="h-8 w-8" />
                    )}
                    <span className="font-bold text-xl font-headline">{siteName}</span>
                </Link>
                <nav id="public-header-nav" className="hidden md:flex items-center space-x-6 text-sm font-medium">
                    <Link href="/" className="transition-colors hover:text-primary">Home</Link>
                    <Link href="/#listings-grid" className="transition-colors hover:text-primary">Listings</Link>
                    <Link href="/documentation" className="transition-colors hover:text-primary">Documentation</Link>
                </nav>
                <div id="public-header-actions" className="flex items-center space-x-4">
                    <Button variant="ghost" asChild>
                        <Link href="/login">Login</Link>
                    </Button>
                    <Button asChild>
                        <Link href="/register">Sign Up</Link>
                    </Button>
                </div>
            </div>
        </header>
    );
}
