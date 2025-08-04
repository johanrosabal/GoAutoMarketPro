
import { Logo } from "@/components/icons/logo";

export function PublicFooter() {
    return (
      <footer id="public-footer" className="bg-secondary/50 border-t">
        <div className="container mx-auto py-6 text-center">
          <p className="text-sm text-muted-foreground">
            &copy; {new Date().getFullYear()} Go AutoMarket Pro. Todos los derechos reservados.
          </p>
        </div>
      </footer>
    );
}
