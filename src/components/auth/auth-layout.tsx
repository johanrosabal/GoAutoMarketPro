
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Logo } from "@/components/icons/logo";
import { db } from "@/lib/firebase";
import { doc, getDoc } from "firebase/firestore";
import { ThemeToggle } from "../shared/theme-toggle";


export function AuthLayout({ children }: { children: React.ReactNode }) {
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
        console.error("Could not fetch site settings for auth layout:", error);
      }
    }
    fetchSiteSettings();
  }, []);


  return (
    <div id="auth-layout" className="min-h-screen flex flex-col items-center justify-center bg-secondary/50 p-4">
       <div id="auth-header-logo" className="absolute top-8 left-8">
         <Link href="/" className="flex items-center space-x-2 text-foreground">
            {logoUrl ? (
                <Image src={logoUrl} alt="Site Logo" width={32} height={32} className="h-8 w-8 object-contain" data-ai-hint="site logo"/>
            ) : (
                <Logo className="h-8 w-8" />
            )}
            <span className="font-bold text-xl font-headline">{siteName}</span>
         </Link>
       </div>
       <div className="absolute top-8 right-8">
            <ThemeToggle />
       </div>
       {children}
    </div>
  );
}
