
import Link from "next/link";
import { Logo } from "@/components/icons/logo";

export function PublicFooter() {
    return (
        <footer id="public-footer" className="border-t">
            <div className="container py-8">
                <div className="flex flex-col md:flex-row justify-between items-center gap-6">
                    <div className="flex items-center gap-2">
                        <Logo className="h-6 w-6" />
                        <p className="text-sm font-semibold">Go AutoMarket Pro</p>
                    </div>
                    <nav className="flex flex-wrap justify-center gap-4 text-sm text-muted-foreground">
                        <Link href="/terms" className="hover:text-foreground">Terms of Service</Link>
                        <Link href="/privacy" className="hover:text-foreground">Privacy Policy</Link>
                        <Link href="/about" className="hover:text-foreground">About Us</Link>
                        <Link href="/contact" className="hover:text-foreground">Contact</Link>
                    </nav>
                     <p className="text-sm text-muted-foreground">&copy; {new Date().getFullYear()} Go AutoMarket Pro. All rights reserved.</p>
                </div>
            </div>
        </footer>
    );
}
