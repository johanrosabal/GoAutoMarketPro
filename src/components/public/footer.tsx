import { Logo } from "@/components/icons/logo";
import { Twitter, Facebook, Instagram } from "lucide-react";

export function PublicFooter() {
  return (
    <footer className="border-t">
      <div className="container flex flex-col items-center justify-between gap-4 py-10 md:h-24 md:flex-row md:py-0">
        <div className="flex flex-col items-center gap-4 px-8 md:flex-row md:gap-2 md:px-0">
          <Logo className="h-6 w-6" />
          <p className="text-center text-sm leading-loose text-muted-foreground md:text-left">
            © {new Date().getFullYear()} Go AutoMarket Pro, Inc. All rights reserved.
          </p>
        </div>
        <div className="flex items-center space-x-4">
            <Twitter className="h-5 w-5 text-muted-foreground hover:text-foreground cursor-pointer" />
            <Facebook className="h-5 w-5 text-muted-foreground hover:text-foreground cursor-pointer" />
            <Instagram className="h-5 w-5 text-muted-foreground hover:text-foreground cursor-pointer" />
        </div>
      </div>
    </footer>
  );
}
