import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Plus, Minus, Trash2, ShoppingCart, Receipt, Store, User, Package, Search, X, Check, Gift } from "lucide-react";
import type { Shop, Agent, Product, LineItem, CreateSaleResponse, SaleWithDetails, PromotionWithProduct } from "@shared/schema";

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

function getCurrentTime(): string {
  return new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

export default function POS() {
  const { toast } = useToast();
  const [selectedShopId, setSelectedShopId] = useState<string>("");
  const [selectedAgentId, setSelectedAgentId] = useState<string>("");
  const [lineItems, setLineItems] = useState<LineItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [qtyDialogItem, setQtyDialogItem] = useState<{ productId: number; productName: string; currentQty: number; maxQty: number } | null>(null);
  const [qtyInput, setQtyInput] = useState("");

  const { data: shops = [], isLoading: shopsLoading } = useQuery<Shop[]>({
    queryKey: ['/api/shops'],
  });

  const { data: agents = [], isLoading: agentsLoading } = useQuery<Agent[]>({
    queryKey: ['/api/agents'],
  });

  const { data: products = [], isLoading: productsLoading } = useQuery<Product[]>({
    queryKey: ['/api/products'],
  });

  const { data: categories = [] } = useQuery<string[]>({
    queryKey: ['/api/categories'],
  });

  const { data: promotions = [] } = useQuery<PromotionWithProduct[]>({
    queryKey: ['/api/promotions'],
  });

  // Get active promotions by product ID
  const getPromoForProduct = (productId: number): PromotionWithProduct | undefined => {
    return promotions.find(p => p.productId === productId && p.isActive === 1);
  };

  // Calculate free items based on promotions
  const calculateFreeItems = (items: LineItem[]): LineItem[] => {
    const freeItems: LineItem[] = [];
    
    for (const item of items) {
      if (item.isFreeItem) continue; // Skip items that are already free
      
      const promo = getPromoForProduct(item.productId);
      if (promo && item.qty >= promo.buyQty) {
        const freeCount = Math.floor(item.qty / promo.buyQty) * promo.freeQty;
        if (freeCount > 0) {
          freeItems.push({
            productId: item.productId,
            productName: item.productName + " (FREE)",
            qty: freeCount,
            unitPrice: 0,
            lineTotal: 0,
            isFreeItem: true,
          });
        }
      }
    }
    
    return freeItems;
  };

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
      // Include both regular items and free items in the sale
      const freeItems = calculateFreeItems(lineItems);
      const allItems = [
        ...lineItems.map(item => ({
          product_id: item.productId,
          qty: item.qty,
          unit_price: item.unitPrice,
          is_free_item: 0,
        })),
        ...freeItems.map(item => ({
          product_id: item.productId,
          qty: item.qty,
          unit_price: 0,
          is_free_item: 1,
        })),
      ];
      
      const payload = {
        shop_id: parseInt(selectedShopId),
        agent_id: parseInt(selectedAgentId),
        items: allItems,
      };
      const response = await apiRequest('POST', '/api/sales', payload);
      return await response.json() as CreateSaleResponse;
    },
    onSuccess: (data) => {
      toast({
        title: "Sale Complete",
        description: `Invoice ${data.invoice_no} - Rs. ${formatCurrency(data.total_amount)}`,
      });
      setLineItems([]);
      queryClient.invalidateQueries({ queryKey: ['/api/sales'] });
      queryClient.invalidateQueries({ queryKey: ['/api/products'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleProductTap = (product: Product) => {
    if (product.stockQty <= 0) {
      toast({ title: "Out of Stock", variant: "destructive" });
      return;
    }

    const existingIndex = lineItems.findIndex(item => item.productId === product.id);
    
    if (existingIndex >= 0) {
      const currentQty = lineItems[existingIndex].qty;
      if (currentQty >= product.stockQty) {
        toast({ title: "Max Stock Reached", variant: "destructive" });
        return;
      }
      const updatedItems = [...lineItems];
      updatedItems[existingIndex].qty = currentQty + 1;
      updatedItems[existingIndex].lineTotal = (currentQty + 1) * product.price;
      setLineItems(updatedItems);
    } else {
      setLineItems([...lineItems, {
        productId: product.id,
        productName: product.name,
        qty: 1,
        unitPrice: product.price,
        lineTotal: product.price,
      }]);
    }
  };

  const handleIncrementQty = (productId: number) => {
    const product = products.find(p => p.id === productId);
    if (!product) return;

    const itemIndex = lineItems.findIndex(item => item.productId === productId);
    if (itemIndex < 0) return;

    const currentQty = lineItems[itemIndex].qty;
    if (currentQty >= product.stockQty) {
      toast({ title: "Max Stock", variant: "destructive" });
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

  const handleOpenQtyDialog = (item: LineItem) => {
    const product = products.find(p => p.id === item.productId);
    if (!product) return;
    setQtyDialogItem({
      productId: item.productId,
      productName: item.productName,
      currentQty: item.qty,
      maxQty: product.stockQty,
    });
    setQtyInput(item.qty.toString());
  };

  const handleSetQty = () => {
    if (!qtyDialogItem) return;
    const newQty = parseInt(qtyInput);
    if (isNaN(newQty) || newQty < 1) {
      handleRemoveItem(qtyDialogItem.productId);
    } else {
      const qty = Math.min(newQty, qtyDialogItem.maxQty);
      const itemIndex = lineItems.findIndex(item => item.productId === qtyDialogItem.productId);
      if (itemIndex >= 0) {
        const updatedItems = [...lineItems];
        const product = products.find(p => p.id === qtyDialogItem.productId);
        if (product) {
          updatedItems[itemIndex].qty = qty;
          updatedItems[itemIndex].lineTotal = qty * product.price;
          setLineItems(updatedItems);
        }
      }
    }
    setQtyDialogItem(null);
  };

  const handleSaveInvoice = () => {
    if (!selectedShopId || !selectedAgentId) {
      toast({ title: "Select shop and agent first", variant: "destructive" });
      return;
    }
    if (lineItems.length === 0) {
      toast({ title: "Add items first", variant: "destructive" });
      return;
    }
    createSaleMutation.mutate();
  };

  const freeItemsForDisplay = calculateFreeItems(lineItems);
  const totalAmount = lineItems.reduce((sum, item) => sum + item.lineTotal, 0);
  const totalItems = lineItems.reduce((sum, item) => sum + item.qty, 0);
  const totalFreeItems = freeItemsForDisplay.reduce((sum, item) => sum + item.qty, 0);
  const isLoading = shopsLoading || agentsLoading || productsLoading;

  return (
    <div className="h-full flex flex-col lg:flex-row overflow-hidden bg-background">
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="p-3 border-b border-border bg-card flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <Select 
              value={selectedShopId} 
              onValueChange={(value) => {
                setSelectedShopId(value);
                setSelectedAgentId("");
              }}
              disabled={isLoading}
            >
              <SelectTrigger data-testid="select-shop" className="h-12 flex-1 text-base">
                <Store className="w-4 h-4 mr-2 text-muted-foreground" />
                <SelectValue placeholder="Select Shop" />
              </SelectTrigger>
              <SelectContent>
                {shops.map((shop) => (
                  <SelectItem key={shop.id} value={shop.id.toString()} className="text-base py-3">
                    {shop.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select 
              value={selectedAgentId} 
              onValueChange={setSelectedAgentId}
              disabled={!selectedShopId || isLoading}
            >
              <SelectTrigger data-testid="select-agent" className="h-12 flex-1 text-base">
                <User className="w-4 h-4 mr-2 text-muted-foreground" />
                <SelectValue placeholder="Select Agent" />
              </SelectTrigger>
              <SelectContent>
                {filteredAgents.map((agent) => (
                  <SelectItem key={agent.id} value={agent.id.toString()} className="text-base py-3">
                    {agent.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
              data-testid="input-search-pos"
              placeholder="Search products..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-12 h-12 text-base"
            />
            {searchQuery && (
              <Button
                variant="ghost"
                size="icon"
                className="absolute right-2 top-1/2 -translate-y-1/2 h-10 w-10"
                onClick={() => setSearchQuery("")}
              >
                <X className="w-5 h-5" />
              </Button>
            )}
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1 -mx-3 px-3">
            <button
              data-testid="button-category-all"
              onClick={() => setCategoryFilter("all")}
              className={`flex-shrink-0 px-4 py-2.5 rounded-full text-sm font-medium transition-all touch-manipulation ${
                categoryFilter === "all"
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover-elevate"
              }`}
            >
              All
            </button>
            {categories.map((category) => (
              <button
                key={category}
                data-testid={`button-category-${category.toLowerCase()}`}
                onClick={() => setCategoryFilter(category)}
                className={`flex-shrink-0 px-4 py-2.5 rounded-full text-sm font-medium transition-all touch-manipulation ${
                  categoryFilter === category
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground hover-elevate"
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-auto p-3">
          {productsLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="w-8 h-8 border-3 border-primary/30 border-t-primary rounded-full animate-spin" />
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Package className="w-16 h-16 text-muted-foreground/30 mb-4" />
              <p className="text-muted-foreground text-lg">No products found</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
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
                    className={`relative flex flex-col items-center p-4 rounded-xl border-2 transition-all touch-manipulation select-none min-h-[140px] ${
                      isOutOfStock 
                        ? 'bg-muted/50 border-border opacity-50 cursor-not-allowed'
                        : itemInCart 
                          ? 'bg-primary/10 border-primary shadow-md scale-[0.98]' 
                          : 'bg-card border-transparent hover-elevate active-elevate-2 active:scale-95'
                    }`}
                  >
                    {itemInCart && (
                      <div className="absolute -top-2 -right-2 min-w-8 h-8 px-2 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-sm font-bold shadow-lg">
                        {itemInCart.qty}
                      </div>
                    )}
                    
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg overflow-hidden bg-muted/50 mb-2 flex-shrink-0">
                      {imageSrc ? (
                        <img 
                          src={imageSrc} 
                          alt={product.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Package className="w-8 h-8 text-muted-foreground/40" />
                        </div>
                      )}
                    </div>
                    
                    <span className="text-sm font-medium text-foreground text-center line-clamp-2 leading-tight mb-1">
                      {product.name}
                    </span>
                    
                    <span className="text-lg font-bold font-mono text-primary">
                      Rs.{formatCurrency(product.price)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="w-full lg:w-[380px] border-t lg:border-t-0 lg:border-l border-border bg-card flex flex-col">
        <div className="p-4 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-primary" />
            <span className="font-semibold text-lg">Cart</span>
            {totalItems > 0 && (
              <span className="bg-primary text-primary-foreground text-xs px-2 py-0.5 rounded-full font-medium">
                {totalItems}
              </span>
            )}
          </div>
          <span className="text-sm text-muted-foreground font-mono">{getCurrentTime()}</span>
        </div>
        
        <div className="flex-1 overflow-auto p-3">
          {lineItems.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-8">
              <div className="w-20 h-20 rounded-full bg-muted/30 flex items-center justify-center mb-4">
                <ShoppingCart className="w-10 h-10 text-muted-foreground/30" />
              </div>
              <p className="text-muted-foreground text-lg">Empty Cart</p>
              <p className="text-muted-foreground/60 text-sm mt-1">Tap products to add</p>
            </div>
          ) : (
            <div className="space-y-2">
              {lineItems.map((item) => {
                const promo = getPromoForProduct(item.productId);
                return (
                  <div 
                    key={item.productId}
                    className="flex items-center gap-2 p-3 rounded-xl bg-background border border-border"
                    data-testid={`row-line-item-${item.productId}`}
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm text-foreground truncate">{item.productName}</p>
                      <p className="text-xs text-muted-foreground font-mono">
                        Rs.{formatCurrency(item.unitPrice)}
                        {promo && (
                          <span className="ml-2 text-emerald-600">
                            (Buy {promo.buyQty} = {promo.freeQty} free)
                          </span>
                        )}
                      </p>
                    </div>
                    
                    <div className="flex items-center gap-1">
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => handleDecrementQty(item.productId)}
                        className="h-10 w-10 rounded-full"
                        data-testid={`button-decrement-${item.productId}`}
                      >
                        <Minus className="w-4 h-4" />
                      </Button>
                      <button
                        onClick={() => handleOpenQtyDialog(item)}
                        className="w-12 h-10 text-center font-mono font-bold text-base bg-muted rounded-lg hover-elevate"
                        data-testid={`button-qty-${item.productId}`}
                      >
                        {item.qty}
                      </button>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => handleIncrementQty(item.productId)}
                        className="h-10 w-10 rounded-full"
                        data-testid={`button-increment-${item.productId}`}
                      >
                        <Plus className="w-4 h-4" />
                      </Button>
                    </div>
                    
                    <div className="w-20 text-right">
                      <p className="font-mono font-bold text-sm text-foreground">
                        {formatCurrency(item.lineTotal)}
                      </p>
                    </div>
                    
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleRemoveItem(item.productId)}
                      className="h-10 w-10 rounded-full text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                      data-testid={`button-remove-item-${item.productId}`}
                    >
                      <Trash2 className="w-5 h-5" />
                    </Button>
                  </div>
                );
              })}
              
              {freeItemsForDisplay.length > 0 && (
                <div className="mt-4 pt-3 border-t border-dashed border-emerald-500/50">
                  <div className="flex items-center gap-2 mb-2">
                    <Gift className="w-4 h-4 text-emerald-600" />
                    <span className="text-sm font-medium text-emerald-600">Free Items</span>
                  </div>
                  {freeItemsForDisplay.map((item, idx) => (
                    <div 
                      key={`free-${item.productId}-${idx}`}
                      className="flex items-center gap-2 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20"
                      data-testid={`row-free-item-${item.productId}`}
                    >
                      <Gift className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm text-foreground truncate">{item.productName}</p>
                      </div>
                      <div className="w-12 text-center font-mono font-bold text-base text-emerald-600">
                        x{item.qty}
                      </div>
                      <div className="w-20 text-right">
                        <p className="font-mono font-bold text-sm text-emerald-600">
                          Rs.0.00
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
        
        <div className="p-4 border-t border-border bg-muted/30">
          {totalFreeItems > 0 && (
            <div className="flex items-center justify-between mb-2 text-emerald-600">
              <span className="text-sm font-medium flex items-center gap-2">
                <Gift className="w-4 h-4" />
                Free Items
              </span>
              <span className="font-mono font-bold" data-testid="text-free-items-count">
                +{totalFreeItems} FREE
              </span>
            </div>
          )}
          <div className="flex items-center justify-between mb-4">
            <span className="text-base font-medium text-muted-foreground">Total</span>
            <span className="text-3xl font-bold font-mono text-foreground" data-testid="text-total-amount">
              Rs.{formatCurrency(totalAmount)}
            </span>
          </div>
          
          <Button
            data-testid="button-save-invoice"
            onClick={handleSaveInvoice}
            disabled={createSaleMutation.isPending || lineItems.length === 0 || !selectedShopId || !selectedAgentId}
            className="w-full h-14 text-lg font-semibold gap-3 rounded-xl"
          >
            {createSaleMutation.isPending ? (
              <>
                <div className="w-5 h-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <Check className="w-6 h-6" />
                Complete Sale
              </>
            )}
          </Button>
        </div>
      </div>

      <Dialog open={!!qtyDialogItem} onOpenChange={(open) => !open && setQtyDialogItem(null)}>
        <DialogContent className="max-w-xs">
          <DialogHeader>
            <DialogTitle>Set Quantity</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm text-muted-foreground mb-3">{qtyDialogItem?.productName}</p>
            <Input
              type="number"
              value={qtyInput}
              onChange={(e) => setQtyInput(e.target.value)}
              className="h-14 text-2xl text-center font-mono"
              min="0"
              max={qtyDialogItem?.maxQty}
              data-testid="input-qty-dialog"
              autoFocus
            />
            <p className="text-xs text-muted-foreground mt-2 text-center">
              Max: {qtyDialogItem?.maxQty} units
            </p>
          </div>
          <DialogFooter className="gap-2">
            <DialogClose asChild>
              <Button variant="outline" className="flex-1 h-12">Cancel</Button>
            </DialogClose>
            <Button onClick={handleSetQty} className="flex-1 h-12" data-testid="button-confirm-qty">
              Set Qty
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
