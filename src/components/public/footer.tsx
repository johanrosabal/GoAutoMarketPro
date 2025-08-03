import Link from "next/link";
import { Logo } from "@/components/icons/logo";
import { Github, Twitter, Facebook } from "lucide-react";

export function PublicFooter() {
  return (
    <footer id="public-footer" className="bg-secondary/50 border-t">
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div id="footer-branding" className="md:col-span-1">
            <Link href="/" className="flex items-center space-x-2">
              <Logo className="h-8 w-8" />
              <span className="font-bold text-xl font-headline">
                Go AutoMarket Pro
              </span>
            </Link>
            <p className="mt-4 text-sm text-muted-foreground">
              The ultimate marketplace for vehicles, parts, and services.
            </p>
          </div>
          <div id="footer-links-quick" className="md:col-span-1">
            <h3 className="font-semibold text-foreground">Quick Links</h3>
            <ul className="mt-4 space-y-2 text-sm">
              <li>
                <Link href="/#hero-section" className="text-muted-foreground hover:text-primary">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/#listings-grid" className="text-muted-foreground hover:text-primary">
                  Listings
                </Link>
              </li>
              <li>
                <Link href="/login" className="text-muted-foreground hover:text-primary">
                  Login
                </Link>
              </li>
              <li>
                <Link href="/register" className="text-muted-foreground hover:text-primary">
                  Register
                </Link>
              </li>
            </ul>
          </div>
          <div id="footer-links-legal" className="md:col-span-1">
            <h3 className="font-semibold text-foreground">Legal</h3>
            <ul className="mt-4 space-y-2 text-sm">
              <li>
                <Link href="#" className="text-muted-foreground hover:text-primary">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link href="#" className="text-muted-foreground hover:text-primary">
                  Privacy Policy
                </Link>
              </li>
               <li>
                <Link href="/documentation" id="documentation-link" className="text-muted-foreground hover:text-primary">
                  Documentation
                </Link>
              </li>
            </ul>
          </div>
          <div id="footer-socials" className="md:col-span-1">
             <h3 className="font-semibold text-foreground">Follow Us</h3>
             <div className="mt-4 flex space-x-4">
                <Link href="#" className="text-muted-foreground hover:text-primary">
                    <Github className="h-6 w-6" />
                </Link>
                <Link href="#" className="text-muted-foreground hover:text-primary">
                    <Twitter className="h-6 w-6" />
                </Link>
                <Link href="#" className="text-muted-foreground hover:text-primary">
                    <Facebook className="h-6 w-6" />
                </Link>
             </div>
          </div>
        </div>
        <div id="footer-copyright" className="mt-8 border-t pt-4 text-center text-sm text-muted-foreground">
          <p>&copy; {new Date().getFullYear()} Go AutoMarket Pro. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
