
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Logo } from "@/components/icons/logo";
import { db } from "@/lib/firebase";
import { doc, getDoc } from "firebase/firestore";

export function PublicFooter() {
    const [siteName, setSiteName] = useState<string>("Go AutoMarket Pro");

    useEffect(() => {
        async function fetchSiteSettings() {
          try {
            const settingsDocRef = doc(db, "settings", "site_config");
            const settingsDoc = await getDoc(settingsDocRef);
            if (settingsDoc.exists()) {
                const settingsData = settingsDoc.data();
                if(settingsData.siteName) {
                    setSiteName(settingsData.siteName)
                }
            }
          } catch (error) {
            console.error("Could not fetch site settings for public footer:", error);
          }
        }
        fetchSiteSettings();
    }, []);

    return (
        <footer id="public-footer" className="border-t">
            <div className="container py-8">
                <div className="flex flex-col md:flex-row justify-between items-center gap-6">
                    <div id="footer-logo-section" className="flex items-center gap-2">
                        <Logo className="h-6 w-6" />
                        <p className="text-sm font-semibold">&copy; {new Date().getFullYear()} {siteName}. All rights reserved.</p>
                    </div>
                    <div id="footer-links-section" className="flex items-center gap-4 text-sm text-muted-foreground">
                        <Link href="/documentation" className="hover:text-primary">Documentation</Link>
                        <Link href="#" className="hover:text-primary">Privacy Policy</Link>
                        <Link href="#" className="hover:text-primary">Terms of Service</Link>
                    </div>
                </div>
            </div>
        </footer>
    );
}
