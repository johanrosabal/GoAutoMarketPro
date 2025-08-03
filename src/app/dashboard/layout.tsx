import { DashboardHeader } from "@/components/dashboard/header";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div id="dashboard-layout" className="min-h-screen">
      <DashboardHeader />
      <main id="dashboard-main-content" className="p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-screen-2xl">{children}</div>
      </main>
    </div>
  );
}
