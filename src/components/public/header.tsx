
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, User as FirebaseUser } from "firebase/auth";
import { auth } from "@/lib/firebase";

import { Button } from "@/components/ui/button";
import { Logo } from "@/components/icons/logo";
import { UserNav } from "@/components/shared/user-nav";

export function PublicHeader() {
    const [user, setUser] = useState<FirebaseUser | null>(null);
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
            setUser(currentUser);
            setLoading(false);
        });
        return () => unsubscribe();
    }, []);

    return (
        <header id="public-header" className="sticky top-0 z-30 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
            <div className="container flex h-16 items-center justify-between">
                <div id="public-header-left" className="flex items-center gap-6">
                    <Link href="/" id="public-header-logo-link" className="flex items-center space-x-2">
                        <Logo className="h-6 w-6" />
                        <span className="font-bold font-headline">Go AutoMarket Pro</span>
                    </Link>
                    <nav id="public-header-nav" className="hidden md:flex gap-6 text-sm">
                        <Link href="/#listings-grid" id="nav-link-listings" className="text-muted-foreground transition-colors hover:text-foreground">Listings</Link>
                        <Link href="/documentation" id="nav-link-documentation" className="text-muted-foreground transition-colors hover:text-foreground">Documentation</Link>
                    </nav>
                </div>
                <div id="public-header-right" className="flex items-center gap-4">
                     {loading ? (
                        <div className="h-10 w-20 animate-pulse rounded-md bg-muted"></div>
                    ) : user ? (
                       <>
                        <Button variant="ghost" onClick={() => router.push('/dashboard')}>Dashboard</Button>
                        <UserNav />
                       </>
                    ) : (
                        <>
                            <Button id="login-button-header" variant="ghost" asChild>
                                <Link href="/login">Login</Link>
                            </Button>
                            <Button id="signup-button-header" asChild>
                                <Link href="/register">Sign Up</Link>
                            </Button>
                        </>
                    )}
                </div>
            </div>
        </header>
    );
}

