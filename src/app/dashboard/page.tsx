import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { StatsCard } from "@/components/dashboard/stats-card";
import { OverviewChart } from "@/components/dashboard/overview-chart";
import { RecentSales } from "@/components/dashboard/recent-sales";
import { Activity, Car, CreditCard, DollarSign, Users, Wrench } from "lucide-react";

export default function DashboardPage() {
  return (
    <div id="dashboard-page" className="space-y-8">
      <div id="dashboard-header-section">
        <h1 className="text-3xl font-bold font-headline">Dashboard</h1>
        <p className="text-muted-foreground">
          Welcome back! Here&apos;s a summary of your account.
        </p>
      </div>
      <div id="dashboard-stats-grid" className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          id="stats-total-revenue"
          title="Total Revenue"
          value="$45,231.89"
          description="+20.1% from last month"
          icon={DollarSign}
        />
        <StatsCard
          id="stats-active-listings"
          title="Active Listings"
          value="124"
          description="+15 from last month"
          icon={Car}
        />
        <StatsCard
          id="stats-managed-users"
          title="Managed Users"
          value="32"
          description="+5 since last week"
          icon={Users}
        />
        <StatsCard
          id="stats-services-rendered"
          title="Services Rendered"
          value="57"
          description="+12 this month"
          icon={Wrench}
        />
      </div>
      <div id="dashboard-main-content-grid" className="grid gap-8 md:grid-cols-2 lg:grid-cols-7">
        <Card id="overview-card" className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Overview</CardTitle>
          </CardHeader>
          <CardContent className="pl-2">
            <OverviewChart />
          </CardContent>
        </Card>
        <Card id="recent-sales-card" className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Recent Sales</CardTitle>
            <CardDescription>
              You made 265 sales this month.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <RecentSales />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
