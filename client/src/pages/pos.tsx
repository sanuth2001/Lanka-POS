import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Plus, Minus, Trash2, ShoppingCart, Receipt, Store, User, Package, Search, X } from "lucide-react";
import type { Shop, Agent, Product, LineItem, CreateSaleResponse, SaleWithDetails } from "@shared/schema";

import riceImage from "@assets/generated_images/rice_5kg_product_image.png";
import sugarImage from "@assets/generated_images/sugar_1kg_product_image.png";
import milkImage from "@assets/generated_images/milk_powder_400g_product_image.png";

const productImages: Record<string, string> = {
  rice: riceImage,
  sugar: sugarImage,
  milk: milkImage,
};

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

function getCurrentDate(): string {
  const now = new Date();
  return now.toISOString().split('T')[0];
}

export default function POS() {
  const { toast } = useToast();
  const [selectedShopId, setSelectedShopId] = useState<string>("");
  const [selectedAgentId, setSelectedAgentId] = useState<string>("");
  const [lineItems, setLineItems] = useState<LineItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  const { data: shops = [], isLoading: shopsLoading } = useQuery<Shop[]>({
    queryKey: ['/api/shops'],
  });

  const { data: agents = [], isLoading: agentsLoading } = useQuery<Agent[]>({
    queryKey: ['/api/agents'],
  });

  const { data: products = [], isLoading: productsLoading } = useQuery<Product[]>({
    queryKey: ['/api/products'],
  });

  const { data: salesData = [], isLoading: salesLoading } = useQuery<SaleWithDetails[]>({
    queryKey: ['/api/sales'],
  });

  const { data: categories = [] } = useQuery<string[]>({
    queryKey: ['/api/categories'],
  });

  const filteredAgents = selectedShopId 
    ? agents.filter(a => a.shopId === parseInt(selectedShopId))
    : agents;

  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = categoryFilter === "all" || product.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const createSaleMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        shop_id: parseInt(selectedShopId),
        agent_id: parseInt(selectedAgentId),
        items: lineItems.map(item => ({
          product_id: item.productId,
          qty: item.qty,
          unit_price: item.unitPrice,
        })),
      };
      const response = await apiRequest('POST', '/api/sales', payload);
      return await response.json() as CreateSaleResponse;
    },
    onSuccess: (data) => {
      toast({
        title: "Invoice Created Successfully",
        description: `Invoice ${data.invoice_no} - Total: LKR ${formatCurrency(data.total_amount)}`,
      });
      setLineItems([]);
      setSelectedShopId("");
      setSelectedAgentId("");
      queryClient.invalidateQueries({ queryKey: ['/api/sales'] });
      queryClient.invalidateQueries({ queryKey: ['/api/products'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error Creating Invoice",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleProductTap = (product: Product) => {
    if (product.stockQty <= 0) {
      toast({
        title: "Out of Stock",
        description: `${product.name} is currently out of stock.`,
        variant: "destructive",
      });
      return;
    }

    const existingIndex = lineItems.findIndex(item => item.productId === product.id);
    
    if (existingIndex >= 0) {
      const currentQty = lineItems[existingIndex].qty;
      if (currentQty >= product.stockQty) {
        toast({
          title: "Insufficient Stock",
          description: `Only ${product.stockQty} units available for ${product.name}.`,
          variant: "destructive",
        });
        return;
      }
      const updatedItems = [...lineItems];
      updatedItems[existingIndex].qty = currentQty + 1;
      updatedItems[existingIndex].lineTotal = (currentQty + 1) * product.price;
      setLineItems(updatedItems);
    } else {
      const newItem: LineItem = {
        productId: product.id,
        productName: product.name,
        qty: 1,
        unitPrice: product.price,
        lineTotal: product.price,
      };
      setLineItems([...lineItems, newItem]);
    }
  };

  const handleIncrementQty = (productId: number) => {
    const product = products.find(p => p.id === productId);
    if (!product) return;

    const itemIndex = lineItems.findIndex(item => item.productId === productId);
    if (itemIndex < 0) return;

    const currentQty = lineItems[itemIndex].qty;
    if (currentQty >= product.stockQty) {
      toast({
        title: "Insufficient Stock",
        description: `Only ${product.stockQty} units available.`,
        variant: "destructive",
      });
      return;
    }

    const updatedItems = [...lineItems];
    updatedItems[itemIndex].qty = currentQty + 1;
    updatedItems[itemIndex].lineTotal = (currentQty + 1) * product.price;
    setLineItems(updatedItems);
  };

  const handleDecrementQty = (productId: number) => {
    const itemIndex = lineItems.findIndex(item => item.productId === productId);
    if (itemIndex < 0) return;

    const currentQty = lineItems[itemIndex].qty;
    if (currentQty <= 1) {
      setLineItems(lineItems.filter(item => item.productId !== productId));
    } else {
      const updatedItems = [...lineItems];
      const product = products.find(p => p.id === productId);
      if (!product) return;
      updatedItems[itemIndex].qty = currentQty - 1;
      updatedItems[itemIndex].lineTotal = (currentQty - 1) * product.price;
      setLineItems(updatedItems);
    }
  };

  const handleRemoveItem = (productId: number) => {
    setLineItems(lineItems.filter(item => item.productId !== productId));
  };

  const handleClearAll = () => {
    setLineItems([]);
  };

  const handleSaveInvoice = () => {
    if (!selectedShopId || !selectedAgentId) {
      toast({
        title: "Missing Information",
        description: "Please select a shop and agent.",
        variant: "destructive",
      });
      return;
    }

    if (lineItems.length === 0) {
      toast({
        title: "Empty Invoice",
        description: "Please add at least one product to the invoice.",
        variant: "destructive",
      });
      return;
    }

    createSaleMutation.mutate();
  };

  const totalAmount = lineItems.reduce((sum, item) => sum + item.lineTotal, 0);
  const totalItems = lineItems.reduce((sum, item) => sum + item.qty, 0);

  const isLoading = shopsLoading || agentsLoading || productsLoading;

  return (
    <div className="h-full bg-background flex flex-col">
      <main className="flex-1 flex flex-col lg:flex-row w-full overflow-hidden">
        <div className="flex-1 p-4 flex flex-col gap-4 overflow-auto">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium uppercase tracking-wide text-muted-foreground flex items-center gap-1.5">
                <Store className="w-3.5 h-3.5" />
                Shop
              </Label>
              <Select 
                value={selectedShopId} 
                onValueChange={(value) => {
                  setSelectedShopId(value);
                  setSelectedAgentId("");
                }}
                disabled={isLoading}
              >
                <SelectTrigger data-testid="select-shop" className="h-10">
                  <SelectValue placeholder="Select shop" />
                </SelectTrigger>
                <SelectContent>
                  {shops.map((shop) => (
                    <SelectItem key={shop.id} value={shop.id.toString()}>
                      {shop.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium uppercase tracking-wide text-muted-foreground flex items-center gap-1.5">
                <User className="w-3.5 h-3.5" />
                Agent
              </Label>
              <Select 
                value={selectedAgentId} 
                onValueChange={setSelectedAgentId}
                disabled={!selectedShopId || isLoading}
              >
                <SelectTrigger data-testid="select-agent" className="h-10">
                  <SelectValue placeholder={selectedShopId ? "Select agent" : "Select shop first"} />
                </SelectTrigger>
                <SelectContent>
                  {filteredAgents.map((agent) => (
                    <SelectItem key={agent.id} value={agent.id.toString()}>
                      {agent.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex-1 flex flex-col">
            <div className="flex flex-col sm:flex-row gap-2 mb-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  data-testid="input-search-pos"
                  placeholder="Search products..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 h-10"
                />
                {searchQuery && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8"
                    onClick={() => setSearchQuery("")}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                )}
              </div>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger data-testid="select-pos-category" className="w-full sm:w-40 h-10">
                  <SelectValue placeholder="All" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories.map((category) => (
                    <SelectItem key={category} value={category}>{category}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="text-xs text-muted-foreground mb-2">
              {filteredProducts.length} of {products.length} products
            </div>
            
            {productsLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Package className="w-12 h-12 text-muted-foreground/50 mb-3" />
                <p className="text-muted-foreground">No products found</p>
                <p className="text-xs text-muted-foreground/70">Try adjusting your search or filter</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 overflow-auto flex-1">
                {filteredProducts.map((product) => {
                  const itemInCart = lineItems.find(item => item.productId === product.id);
                  const imageKey = product.image || '';
                  const imageSrc = productImages[imageKey];
                  const isOutOfStock = product.stockQty <= 0;
                  
                  return (
                    <button
                      key={product.id}
                      data-testid={`button-product-${product.id}`}
                      onClick={() => handleProductTap(product)}
                      disabled={isOutOfStock}
                      className={`relative flex flex-col items-center p-3 rounded-lg border transition-all touch-manipulation select-none ${
                        isOutOfStock 
                          ? 'bg-muted/50 border-border opacity-60 cursor-not-allowed'
                          : itemInCart 
                            ? 'bg-primary/10 border-primary shadow-sm' 
                            : 'bg-card border-card-border hover-elevate active-elevate-2'
                      }`}
                    >
                      {itemInCart && (
                        <div className="absolute -top-2 -right-2 w-6 h-6 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-xs font-bold">
                          {itemInCart.qty}
                        </div>
                      )}
                      
                      <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-md overflow-hidden bg-muted/30 mb-2">
                        {imageSrc ? (
                          <img 
                            src={imageSrc} 
                            alt={product.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Package className="w-8 h-8 text-muted-foreground/50" />
                          </div>
                        )}
                      </div>
                      
                      <span className="text-sm font-medium text-foreground text-center line-clamp-2 leading-tight">
                        {product.name}
                      </span>
                      
                      <span className="text-base font-bold font-mono text-primary mt-1">
                        Rs. {formatCurrency(product.price)}
                      </span>
                      
                      <span className={`text-xs mt-1 ${isOutOfStock ? 'text-destructive' : 'text-muted-foreground'}`}>
                        {isOutOfStock ? 'Out of Stock' : `Stock: ${product.stockQty}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="w-full lg:w-96 border-t lg:border-t-0 lg:border-l border-border bg-card flex flex-col">
          <div className="p-4 border-b border-border">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-foreground flex items-center gap-2">
                <Receipt className="w-5 h-5 text-primary" />
                Current Order
              </h2>
              {lineItems.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleClearAll}
                  className="text-muted-foreground text-xs"
                  data-testid="button-clear-all"
                >
                  Clear All
                </Button>
              )}
            </div>
            {lineItems.length > 0 && (
              <p className="text-xs text-muted-foreground mt-1">
                {totalItems} item{totalItems !== 1 ? 's' : ''} in cart
              </p>
            )}
          </div>
          
          <div className="flex-1 overflow-auto p-4">
            {lineItems.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-8">
                <div className="w-16 h-16 rounded-full bg-muted/50 flex items-center justify-center mb-4">
                  <ShoppingCart className="w-8 h-8 text-muted-foreground/50" />
                </div>
                <p className="text-muted-foreground text-sm">No items in cart</p>
                <p className="text-muted-foreground/70 text-xs mt-1">Tap products to add</p>
              </div>
            ) : (
              <div className="space-y-3">
                {lineItems.map((item) => (
                  <div 
                    key={item.productId}
                    className="flex items-center gap-3 p-3 rounded-lg bg-background border border-border"
                    data-testid={`row-line-item-${item.productId}`}
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm text-foreground truncate">{item.productName}</p>
                      <p className="text-xs text-muted-foreground font-mono">
                        Rs. {formatCurrency(item.unitPrice)} each
                      </p>
                    </div>
                    
                    <div className="flex items-center gap-1">
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => handleDecrementQty(item.productId)}
                        className="h-8 w-8"
                        data-testid={`button-decrement-${item.productId}`}
                      >
                        <Minus className="w-3 h-3" />
                      </Button>
                      <span className="w-8 text-center font-mono font-medium text-sm">
                        {item.qty}
                      </span>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => handleIncrementQty(item.productId)}
                        className="h-8 w-8"
                        data-testid={`button-increment-${item.productId}`}
                      >
                        <Plus className="w-3 h-3" />
                      </Button>
                    </div>
                    
                    <div className="w-20 text-right">
                      <p className="font-mono font-semibold text-sm text-foreground">
                        {formatCurrency(item.lineTotal)}
                      </p>
                    </div>
                    
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleRemoveItem(item.productId)}
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      data-testid={`button-remove-item-${item.productId}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
          
          <div className="p-4 border-t border-border bg-muted/30">
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm font-medium text-muted-foreground">Total (LKR)</span>
              <span className="text-2xl font-bold font-mono text-foreground" data-testid="text-total-amount">
                Rs. {formatCurrency(totalAmount)}
              </span>
            </div>
            
            <Button
              data-testid="button-save-invoice"
              onClick={handleSaveInvoice}
              disabled={createSaleMutation.isPending || lineItems.length === 0 || !selectedShopId || !selectedAgentId}
              className="w-full h-12 text-base font-medium gap-2"
            >
              {createSaleMutation.isPending ? (
                <>
                  <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <Receipt className="w-5 h-5" />
                  Complete Sale
                </>
              )}
            </Button>
          </div>
        </div>
      </main>

      {salesData.length > 0 && (
        <div className="border-t border-border bg-card">
          <div className="max-w-7xl mx-auto px-4 py-4">
            <h3 className="text-sm font-medium text-muted-foreground mb-3 flex items-center gap-2">
              <Receipt className="w-4 h-4" />
              Recent Sales
            </h3>
            <div className="flex gap-3 overflow-x-auto pb-2">
              {salesData.slice(0, 5).map((sale) => (
                <div 
                  key={sale.id}
                  className="flex-shrink-0 bg-background border border-border rounded-lg p-3 min-w-[200px]"
                  data-testid={`card-sale-${sale.id}`}
                >
                  <p className="font-mono text-xs font-medium text-foreground">{sale.invoiceNo}</p>
                  <p className="text-xs text-muted-foreground mt-1">{sale.shopName}</p>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-xs text-muted-foreground">{sale.date}</span>
                    <span className="font-mono text-sm font-semibold text-primary">
                      Rs. {formatCurrency(sale.totalAmount)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
