
"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Menu, X } from "lucide-react";
import { mainNavItems, geographyNavItems, vehicleConfigNavItems, listingConfigNavItems, financeNavItems } from "./header";
import { cn } from "@/lib/utils";

interface MobileSidebarProps {
    userRole: string;
}

export function MobileSidebar({ userRole }: MobileSidebarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();

  const canSeeAdminMenus = userRole === 'ADMIN';
  const filteredMainNavItems = mainNavItems.filter(item => item.roles.includes(userRole));

  const renderNavLinks = (items: typeof mainNavItems) => (
    <ul className="space-y-1">
      {items.map((item) => (
        <li key={item.href}>
          <Button
            asChild
            variant="ghost"
            className={cn(
              "w-full justify-start",
              pathname === item.href && "bg-accent"
            )}
            onClick={() => setIsOpen(false)}
          >
            <Link href={item.href}>
              <item.icon className="mr-2 h-4 w-4" />
              {item.label}
            </Link>
          </Button>
        </li>
      ))}
    </ul>
  );

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden"
          aria-label="Abrir menú"
        >
          <Menu className="h-6 w-6" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-full max-w-xs p-0">
        <div className="flex flex-col h-full">
            <SheetHeader className="p-4 border-b">
                <SheetTitle className="text-lg font-semibold">Menú</SheetTitle>
            </SheetHeader>
          <nav className="flex-grow p-4 overflow-y-auto">
            {renderNavLinks(filteredMainNavItems)}
            {canSeeAdminMenus && (
              <Accordion type="multiple" className="w-full mt-4">
                <AccordionItem value="geography">
                  <AccordionTrigger>Geografía</AccordionTrigger>
                  <AccordionContent className="pl-2">
                    {renderNavLinks(geographyNavItems)}
                  </AccordionContent>
                </AccordionItem>
                 <AccordionItem value="vehicle-config">
                  <AccordionTrigger>Config. Vehículos</AccordionTrigger>
                  <AccordionContent className="pl-2">
                    {renderNavLinks(vehicleConfigNavItems)}
                  </AccordionContent>
                </AccordionItem>
                 <AccordionItem value="listing-config">
                  <AccordionTrigger>Config. Anuncios</AccordionTrigger>
                  <AccordionContent className="pl-2">
                    {renderNavLinks(listingConfigNavItems)}
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="finance">
                  <AccordionTrigger>Finanzas</AccordionTrigger>
                  <AccordionContent className="pl-2">
                    {renderNavLinks(financeNavItems)}
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            )}
          </nav>
        </div>
      </SheetContent>
    </Sheet>
  );
}
