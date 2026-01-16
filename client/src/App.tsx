import { Switch, Route, useLocation, Link } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { 
  Sidebar, 
  SidebarContent, 
  SidebarGroup, 
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger
} from "@/components/ui/sidebar";
import { ShoppingCart, Package, LayoutDashboard, Boxes, Gift, TrendingUp } from "lucide-react";
import NotFound from "@/pages/not-found";
import POS from "@/pages/pos";
import Inventory from "@/pages/inventory";
import Dashboard from "@/pages/dashboard";
import InventoryDashboard from "@/pages/inventory-dashboard";
import Promotions from "@/pages/promotions";
import ProfitReport from "@/pages/profit-report";

const navItems = [
  { title: "Point of Sale", url: "/", icon: ShoppingCart },
  { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
  { title: "Stock Overview", url: "/stock", icon: Boxes },
  { title: "Promotions", url: "/promotions", icon: Gift },
  { title: "Profit Report", url: "/profit", icon: TrendingUp },
  { title: "Inventory", url: "/inventory", icon: Package },
];

function AppSidebar() {
  const [location] = useLocation();
  
  return (
    <Sidebar>
      <SidebarContent>
        <div className="p-4 border-b border-sidebar-border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
              <ShoppingCart className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="font-bold text-sidebar-foreground">Sri Lanka POS</h1>
              <p className="text-xs text-sidebar-foreground/60">Shop Management</p>
            </div>
          </div>
        </div>
        <SidebarGroup className="pt-2">
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild isActive={location === item.url} className="h-11">
                    <Link href={item.url} data-testid={`link-nav-${item.title.toLowerCase().replace(/\s+/g, '-')}`}>
                      <item.icon className="w-5 h-5" />
                      <span className="font-medium">{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={POS} />
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/stock" component={InventoryDashboard} />
      <Route path="/promotions" component={Promotions} />
      <Route path="/profit" component={ProfitReport} />
      <Route path="/inventory" component={Inventory} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  const style = {
    "--sidebar-width": "15rem",
    "--sidebar-width-icon": "3.5rem",
  };

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <SidebarProvider style={style as React.CSSProperties}>
          <div className="flex min-h-screen w-full">
            <AppSidebar />
            <div className="flex flex-col flex-1">
              <header className="flex items-center gap-2 p-3 border-b border-border bg-card lg:hidden">
                <SidebarTrigger data-testid="button-sidebar-toggle" />
                <span className="font-semibold text-foreground">Sri Lanka POS</span>
              </header>
              <main className="flex-1 overflow-auto bg-background">
                <Router />
              </main>
            </div>
          </div>
        </SidebarProvider>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
