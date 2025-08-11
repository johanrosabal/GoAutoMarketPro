
"use client";

import { DashboardHeader } from "@/components/dashboard/header";
import { ShoppingCartProvider } from "@/hooks/use-shopping-cart";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ShoppingCartProvider>
      <div id="dashboard-layout" className="min-h-screen">
        <DashboardHeader />
        <main id="dashboard-main-content" className="mx-auto w-full max-w-screen-2xl p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </ShoppingCartProvider>
  );
}
