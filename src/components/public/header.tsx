
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/icons/logo";

export function PublicHeader() {
  return (
    <header id="public-header" className="sticky top-0 z-40 w-full border-b bg-background">
      <div className="container mx-auto flex h-16 items-center justify-between space-x-4">
        <div id="header-logo-container">
          <Link href="/" className="flex items-center space-x-2">
            <Logo className="h-8 w-8" />
            <span className="font-bold text-xl font-headline">Go AutoMarket Pro</span>
          </Link>
        </div>
        <div id="header-nav-container" className="flex items-center space-x-2">
          <Button variant="ghost" asChild>
            <Link href="/documentation">Documentación</Link>
          </Button>
          <Button variant="ghost" asChild>
            <Link href="/login">Iniciar Sesión</Link>
          </Button>
          <Button asChild>
            <Link href="/register">Registro</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
