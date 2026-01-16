import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Package, 
  AlertTriangle, 
  CheckCircle, 
  XCircle,
  TrendingUp,
  Boxes,
  DollarSign,
  BarChart3
} from "lucide-react";
import type { Product } from "@shared/schema";

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-LK', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

function getStockStatus(qty: number): { label: string; color: string; icon: typeof CheckCircle } {
  if (qty === 0) return { label: "Out of Stock", color: "text-red-500 bg-red-500/10", icon: XCircle };
  if (qty < 10) return { label: "Low Stock", color: "text-amber-500 bg-amber-500/10", icon: AlertTriangle };
  if (qty < 30) return { label: "Medium", color: "text-blue-500 bg-blue-500/10", icon: Package };
  return { label: "Good Stock", color: "text-emerald-500 bg-emerald-500/10", icon: CheckCircle };
}

export default function InventoryDashboard() {
  const { data: products = [], isLoading } = useQuery<Product[]>({
    queryKey: ['/api/products'],
  });

  const { data: categories = [] } = useQuery<string[]>({
    queryKey: ['/api/categories'],
  });

  const totalProducts = products.length;
  const totalValue = products.reduce((sum, p) => sum + (p.price * p.stockQty), 0);
  const totalItems = products.reduce((sum, p) => sum + p.stockQty, 0);
  
  const outOfStock = products.filter(p => p.stockQty === 0);
  const lowStock = products.filter(p => p.stockQty > 0 && p.stockQty < 10);
  const goodStock = products.filter(p => p.stockQty >= 10);

  const categoryStats = categories.map(cat => {
    const catProducts = products.filter(p => p.category === cat);
    const value = catProducts.reduce((sum, p) => sum + (p.price * p.stockQty), 0);
    const items = catProducts.reduce((sum, p) => sum + p.stockQty, 0);
    return { name: cat, products: catProducts.length, value, items };
  }).sort((a, b) => b.value - a.value);

  const maxCategoryValue = Math.max(...categoryStats.map(c => c.value), 1);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="w-8 h-8 border-3 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <Boxes className="w-7 h-7 text-primary" />
          Inventory Overview
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Real-time stock visibility and analysis
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-purple-500/10 to-purple-500/5 border-purple-500/20">
          <CardContent className="p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Value</p>
                <p className="text-2xl sm:text-3xl font-bold font-mono text-purple-600 dark:text-purple-400 mt-1" data-testid="text-inventory-total-value">
                  Rs.{formatCurrency(totalValue)}
                </p>
                <p className="text-xs text-muted-foreground mt-2">
                  {totalItems.toLocaleString()} total items
                </p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-purple-500/20 flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-purple-600 dark:text-purple-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-emerald-500/10 to-emerald-500/5 border-emerald-500/20">
          <CardContent className="p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Good Stock</p>
                <p className="text-2xl sm:text-3xl font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-1" data-testid="text-good-stock-count">
                  {goodStock.length}
                </p>
                <p className="text-xs text-muted-foreground mt-2">
                  {totalProducts > 0 ? Math.round((goodStock.length / totalProducts) * 100) : 0}% of products
                </p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-emerald-500/20 flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-amber-500/10 to-amber-500/5 border-amber-500/20">
          <CardContent className="p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Low Stock</p>
                <p className="text-2xl sm:text-3xl font-bold font-mono text-amber-600 dark:text-amber-400 mt-1" data-testid="text-low-stock-count">
                  {lowStock.length}
                </p>
                <p className="text-xs text-muted-foreground mt-2">
                  Need restock soon
                </p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-amber-500/20 flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-amber-600 dark:text-amber-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-red-500/10 to-red-500/5 border-red-500/20">
          <CardContent className="p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Out of Stock</p>
                <p className="text-2xl sm:text-3xl font-bold font-mono text-red-600 dark:text-red-400 mt-1" data-testid="text-out-stock-count">
                  {outOfStock.length}
                </p>
                <p className="text-xs text-muted-foreground mt-2">
                  Needs immediate action
                </p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-red-500/20 flex items-center justify-center">
                <XCircle className="w-6 h-6 text-red-600 dark:text-red-400" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-primary" />
              Value by Category
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {categoryStats.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">No categories found</p>
            ) : (
              categoryStats.map((cat) => (
                <div key={cat.name} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-sm">{cat.name}</span>
                    <span className="font-mono text-sm font-semibold text-primary">
                      Rs.{formatCurrency(cat.value)}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Progress 
                      value={(cat.value / maxCategoryValue) * 100} 
                      className="flex-1 h-3"
                    />
                    <span className="text-xs text-muted-foreground w-20 text-right">
                      {cat.products} products
                    </span>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" />
              Stock Status Overview
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center gap-4 p-3 rounded-xl bg-emerald-500/10">
                <div className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                  <CheckCircle className="w-5 h-5 text-emerald-600" />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-sm">Good Stock (10+ units)</p>
                  <p className="text-xs text-muted-foreground">{goodStock.length} products ready for sale</p>
                </div>
                <span className="text-2xl font-bold font-mono text-emerald-600">{goodStock.length}</span>
              </div>

              <div className="flex items-center gap-4 p-3 rounded-xl bg-amber-500/10">
                <div className="w-10 h-10 rounded-lg bg-amber-500/20 flex items-center justify-center">
                  <AlertTriangle className="w-5 h-5 text-amber-600" />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-sm">Low Stock (1-9 units)</p>
                  <p className="text-xs text-muted-foreground">Restock recommended</p>
                </div>
                <span className="text-2xl font-bold font-mono text-amber-600">{lowStock.length}</span>
              </div>

              <div className="flex items-center gap-4 p-3 rounded-xl bg-red-500/10">
                <div className="w-10 h-10 rounded-lg bg-red-500/20 flex items-center justify-center">
                  <XCircle className="w-5 h-5 text-red-600" />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-sm">Out of Stock (0 units)</p>
                  <p className="text-xs text-muted-foreground">Cannot sell - urgent restock</p>
                </div>
                <span className="text-2xl font-bold font-mono text-red-600">{outOfStock.length}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <Package className="w-5 h-5 text-primary" />
            All Products Stock Level
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {products.map((product) => {
              const status = getStockStatus(product.stockQty);
              const StatusIcon = status.icon;
              const maxStock = 200;
              const stockPercent = Math.min((product.stockQty / maxStock) * 100, 100);
              
              return (
                <div 
                  key={product.id}
                  className="flex items-center gap-3 p-3 rounded-xl border border-border bg-card hover-elevate"
                  data-testid={`stock-card-${product.id}`}
                >
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${status.color}`}>
                    <StatusIcon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{product.name}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                        <div 
                          className={`h-full transition-all ${
                            product.stockQty === 0 ? 'bg-red-500' :
                            product.stockQty < 10 ? 'bg-amber-500' :
                            product.stockQty < 30 ? 'bg-blue-500' : 'bg-emerald-500'
                          }`}
                          style={{ width: `${stockPercent}%` }}
                        />
                      </div>
                      <span className="font-mono text-xs font-semibold w-10 text-right">
                        {product.stockQty}
                      </span>
                    </div>
                  </div>
                  <Badge variant="secondary" className="text-xs flex-shrink-0">
                    {product.category || "Other"}
                  </Badge>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {(lowStock.length > 0 || outOfStock.length > 0) && (
        <Card className="border-amber-500/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2 text-amber-600 dark:text-amber-400">
              <AlertTriangle className="w-5 h-5" />
              Restock Alerts
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {[...outOfStock, ...lowStock].map((product) => {
                const isOut = product.stockQty === 0;
                return (
                  <div 
                    key={product.id}
                    className={`flex items-center justify-between p-3 rounded-lg ${isOut ? 'bg-red-500/10' : 'bg-amber-500/10'}`}
                  >
                    <div className="flex items-center gap-3">
                      {isOut ? (
                        <XCircle className="w-5 h-5 text-red-500" />
                      ) : (
                        <AlertTriangle className="w-5 h-5 text-amber-500" />
                      )}
                      <div>
                        <p className="font-medium text-sm">{product.name}</p>
                        <p className="text-xs text-muted-foreground">{product.category}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`font-mono font-bold ${isOut ? 'text-red-500' : 'text-amber-500'}`}>
                        {product.stockQty} left
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {isOut ? 'OUT OF STOCK' : 'Low stock'}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
