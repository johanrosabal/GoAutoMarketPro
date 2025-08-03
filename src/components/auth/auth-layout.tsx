import Link from "next/link";
import { Logo } from "@/components/icons/logo";

export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div id="auth-layout" className="min-h-screen flex flex-col items-center justify-center bg-secondary/50 p-4">
       <div id="auth-header-logo" className="absolute top-8 left-8">
         <Link href="/" className="flex items-center space-x-2 text-foreground">
            <Logo className="h-8 w-8" />
            <span className="font-bold text-xl font-headline">Go AutoMarket Pro</span>
         </Link>
       </div>
       {children}
    </div>
  );
}
