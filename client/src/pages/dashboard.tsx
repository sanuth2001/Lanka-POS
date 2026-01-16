import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogClose } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { 
  TrendingUp, 
  TrendingDown,
  DollarSign, 
  ShoppingCart, 
  Receipt, 
  Package,
  Calendar,
  Search,
  Clock,
  ChevronRight,
  ArrowUpRight,
  ArrowDownRight
} from "lucide-react";
import type { SaleWithDetails, Product } from "@shared/schema";

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

function formatTime(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

function getToday(): string {
  return new Date().toISOString().split('T')[0];
}

interface SaleItemDetail {
  id: number;
  saleId: number;
  productId: number;
  qty: number;
  unitPrice: number;
  lineTotal: number;
  productName?: string;
}

export default function Dashboard() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSale, setSelectedSale] = useState<SaleWithDetails | null>(null);
  const [selectedSaleItems, setSelectedSaleItems] = useState<SaleItemDetail[]>([]);

  const { data: sales = [], isLoading: salesLoading } = useQuery<SaleWithDetails[]>({
    queryKey: ['/api/sales'],
  });

  const { data: products = [] } = useQuery<Product[]>({
    queryKey: ['/api/products'],
  });

  const today = getToday();
  const todaySales = sales.filter(s => s.date === today);
  const todayTotal = todaySales.reduce((sum, s) => sum + s.totalAmount, 0);
  const todayCount = todaySales.length;

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().split('T')[0];
  const yesterdaySales = sales.filter(s => s.date === yesterdayStr);
  const yesterdayTotal = yesterdaySales.reduce((sum, s) => sum + s.totalAmount, 0);

  const salesGrowth = yesterdayTotal > 0 ? ((todayTotal - yesterdayTotal) / yesterdayTotal) * 100 : 0;
  const isGrowthPositive = salesGrowth >= 0;

  const averageSale = todayCount > 0 ? todayTotal / todayCount : 0;

  const totalInventoryValue = products.reduce((sum, p) => sum + (p.price * p.stockQty), 0);
  const lowStockCount = products.filter(p => p.stockQty < 10).length;

  const filteredSales = sales.filter(sale => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      sale.invoiceNo.toLowerCase().includes(query) ||
      sale.shopName.toLowerCase().includes(query) ||
      sale.agentName.toLowerCase().includes(query)
    );
  });

  const handleViewSale = async (sale: SaleWithDetails) => {
    setSelectedSale(sale);
    try {
      const response = await fetch(`/api/sales/${sale.id}/items`);
      if (response.ok) {
        const items = await response.json();
        const itemsWithNames = items.map((item: SaleItemDetail) => ({
          ...item,
          productName: products.find(p => p.id === item.productId)?.name || `Product #${item.productId}`
        }));
        setSelectedSaleItems(itemsWithNames);
      }
    } catch (e) {
      console.error('Failed to fetch sale items', e);
    }
  };

  const hourlyData: { hour: string; amount: number }[] = [];
  for (let i = 6; i <= 21; i++) {
    const hourSales = todaySales.filter(s => {
      const saleHour = new Date(s.timestamp).getHours();
      return saleHour === i;
    });
    hourlyData.push({
      hour: `${i > 12 ? i - 12 : i}${i >= 12 ? 'pm' : 'am'}`,
      amount: hourSales.reduce((sum, s) => sum + s.totalAmount, 0)
    });
  }

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
          <p className="text-sm text-muted-foreground flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-emerald-500/10 to-emerald-500/5 border-emerald-500/20">
          <CardContent className="p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Today's Sales</p>
                <p className="text-2xl sm:text-3xl font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-1" data-testid="text-today-sales">
                  Rs.{formatCurrency(todayTotal)}
                </p>
                <div className="flex items-center gap-1 mt-2">
                  {isGrowthPositive ? (
                    <ArrowUpRight className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <ArrowDownRight className="w-4 h-4 text-red-500" />
                  )}
                  <span className={`text-xs font-medium ${isGrowthPositive ? 'text-emerald-600' : 'text-red-500'}`}>
                    {Math.abs(salesGrowth).toFixed(1)}% vs yesterday
                  </span>
                </div>
              </div>
              <div className="w-12 h-12 rounded-xl bg-emerald-500/20 flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-blue-500/10 to-blue-500/5 border-blue-500/20">
          <CardContent className="p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Invoices Today</p>
                <p className="text-2xl sm:text-3xl font-bold font-mono text-blue-600 dark:text-blue-400 mt-1" data-testid="text-today-count">
                  {todayCount}
                </p>
                <p className="text-xs text-muted-foreground mt-2">
                  Avg: Rs.{formatCurrency(averageSale)}
                </p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-blue-500/20 flex items-center justify-center">
                <Receipt className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-purple-500/10 to-purple-500/5 border-purple-500/20">
          <CardContent className="p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Inventory Value</p>
                <p className="text-2xl sm:text-3xl font-bold font-mono text-purple-600 dark:text-purple-400 mt-1" data-testid="text-inventory-value">
                  Rs.{formatCurrency(totalInventoryValue)}
                </p>
                <p className="text-xs text-muted-foreground mt-2">
                  {products.length} products
                </p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-purple-500/20 flex items-center justify-center">
                <Package className="w-6 h-6 text-purple-600 dark:text-purple-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className={`bg-gradient-to-br ${lowStockCount > 0 ? 'from-amber-500/10 to-amber-500/5 border-amber-500/20' : 'from-gray-500/10 to-gray-500/5 border-border'}`}>
          <CardContent className="p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Low Stock Items</p>
                <p className={`text-2xl sm:text-3xl font-bold font-mono mt-1 ${lowStockCount > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-foreground'}`} data-testid="text-low-stock">
                  {lowStockCount}
                </p>
                <p className="text-xs text-muted-foreground mt-2">
                  Below 10 units
                </p>
              </div>
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${lowStockCount > 0 ? 'bg-amber-500/20' : 'bg-muted'}`}>
                <TrendingDown className={`w-6 h-6 ${lowStockCount > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-muted-foreground'}`} />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-4">
              <CardTitle className="text-lg flex items-center gap-2">
                <Clock className="w-5 h-5 text-primary" />
                Recent Orders
              </CardTitle>
              <div className="relative flex-1 max-w-xs">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search orders..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 h-10"
                  data-testid="input-search-orders"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {salesLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="w-8 h-8 border-3 border-primary/30 border-t-primary rounded-full animate-spin" />
              </div>
            ) : filteredSales.length === 0 ? (
              <div className="py-12 text-center">
                <Receipt className="w-16 h-16 mx-auto text-muted-foreground/30 mb-4" />
                <p className="text-muted-foreground text-lg">No orders yet</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-[400px] overflow-auto">
                {filteredSales.slice(0, 20).map((sale) => (
                  <button
                    key={sale.id}
                    onClick={() => handleViewSale(sale)}
                    className="w-full flex items-center gap-3 p-3 rounded-xl bg-muted/30 hover-elevate text-left transition-all"
                    data-testid={`button-order-${sale.id}`}
                  >
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <Receipt className="w-5 h-5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-semibold text-sm text-foreground">{sale.invoiceNo}</span>
                        {sale.date === today && (
                          <Badge variant="secondary" className="text-xs">Today</Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground truncate">{sale.shopName} - {sale.agentName}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="font-mono font-bold text-primary">Rs.{formatCurrency(sale.totalAmount)}</p>
                      <p className="text-xs text-muted-foreground">{sale.date}</p>
                    </div>
                    <ChevronRight className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" />
              Today's Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-4 rounded-xl bg-gradient-to-br from-primary/10 to-primary/5">
              <p className="text-sm text-muted-foreground mb-1">Total Revenue</p>
              <p className="text-3xl font-bold font-mono text-primary" data-testid="text-summary-revenue">
                Rs.{formatCurrency(todayTotal)}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-lg bg-muted/50">
                <p className="text-xs text-muted-foreground">Orders</p>
                <p className="text-xl font-bold font-mono">{todayCount}</p>
              </div>
              <div className="p-3 rounded-lg bg-muted/50">
                <p className="text-xs text-muted-foreground">Avg Order</p>
                <p className="text-xl font-bold font-mono">Rs.{formatCurrency(averageSale)}</p>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Clock className="w-4 h-4" />
                Hourly Sales
              </p>
              <div className="flex items-end gap-1 h-16">
                {hourlyData.map((data, idx) => {
                  const maxAmount = Math.max(...hourlyData.map(d => d.amount), 1);
                  const height = data.amount > 0 ? Math.max((data.amount / maxAmount) * 100, 10) : 0;
                  return (
                    <div key={idx} className="flex-1 flex flex-col items-center gap-1">
                      <div 
                        className={`w-full rounded-t transition-all ${data.amount > 0 ? 'bg-primary' : 'bg-muted/30'}`}
                        style={{ height: `${height}%`, minHeight: data.amount > 0 ? '8px' : '2px' }}
                        title={`${data.hour}: Rs.${formatCurrency(data.amount)}`}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="flex justify-between text-[10px] text-muted-foreground">
                <span>6am</span>
                <span>12pm</span>
                <span>6pm</span>
                <span>9pm</span>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">Comparison</p>
              <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                <span className="text-sm">Yesterday</span>
                <span className="font-mono font-semibold">Rs.{formatCurrency(yesterdayTotal)}</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                <span className="text-sm">Difference</span>
                <span className={`font-mono font-semibold ${isGrowthPositive ? 'text-emerald-600' : 'text-red-500'}`}>
                  {isGrowthPositive ? '+' : ''}Rs.{formatCurrency(todayTotal - yesterdayTotal)}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Dialog open={!!selectedSale} onOpenChange={(open) => !open && setSelectedSale(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Receipt className="w-5 h-5 text-primary" />
              {selectedSale?.invoiceNo}
            </DialogTitle>
          </DialogHeader>
          {selectedSale && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-muted-foreground">Shop</p>
                  <p className="font-medium">{selectedSale.shopName}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Agent</p>
                  <p className="font-medium">{selectedSale.agentName}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Date</p>
                  <p className="font-medium">{selectedSale.date}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Total</p>
                  <p className="font-bold text-primary font-mono">Rs.{formatCurrency(selectedSale.totalAmount)}</p>
                </div>
              </div>

              <div className="border-t pt-4">
                <p className="text-sm font-medium text-muted-foreground mb-3">Items</p>
                <div className="space-y-2 max-h-[200px] overflow-auto">
                  {selectedSaleItems.map((item) => (
                    <div key={item.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/30">
                      <div>
                        <p className="font-medium text-sm">{item.productName}</p>
                        <p className="text-xs text-muted-foreground">
                          {item.qty} x Rs.{formatCurrency(item.unitPrice)}
                        </p>
                      </div>
                      <p className="font-mono font-semibold text-sm">Rs.{formatCurrency(item.lineTotal)}</p>
                    </div>
                  ))}
                </div>
              </div>
              
              <DialogClose asChild>
                <Button variant="outline" className="w-full h-12">Close</Button>
              </DialogClose>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
