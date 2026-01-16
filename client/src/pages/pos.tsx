import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Plus, Trash2, ShoppingCart, Receipt, Store, User, Package } from "lucide-react";
import type { Shop, Agent, Product, LineItem, CreateSaleResponse, SaleWithDetails } from "@shared/schema";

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
  const [selectedProductId, setSelectedProductId] = useState<string>("");
  const [quantity, setQuantity] = useState<number>(1);
  const [lineItems, setLineItems] = useState<LineItem[]>([]);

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

  const filteredAgents = selectedShopId 
    ? agents.filter(a => a.shopId === parseInt(selectedShopId))
    : agents;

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
      setSelectedProductId("");
      setQuantity(1);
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

  const handleAddToInvoice = () => {
    if (!selectedProductId || quantity <= 0) {
      toast({
        title: "Invalid Selection",
        description: "Please select a product and enter a valid quantity.",
        variant: "destructive",
      });
      return;
    }

    const product = products.find(p => p.id === parseInt(selectedProductId));
    if (!product) return;

    if (quantity > product.stockQty) {
      toast({
        title: "Insufficient Stock",
        description: `Only ${product.stockQty} units available for ${product.name}.`,
        variant: "destructive",
      });
      return;
    }

    const existingIndex = lineItems.findIndex(item => item.productId === product.id);
    
    if (existingIndex >= 0) {
      const updatedItems = [...lineItems];
      const newQty = updatedItems[existingIndex].qty + quantity;
      if (newQty > product.stockQty) {
        toast({
          title: "Insufficient Stock",
          description: `Cannot add more. Only ${product.stockQty} units available.`,
          variant: "destructive",
        });
        return;
      }
      updatedItems[existingIndex].qty = newQty;
      updatedItems[existingIndex].lineTotal = newQty * product.price;
      setLineItems(updatedItems);
    } else {
      const newItem: LineItem = {
        productId: product.id,
        productName: product.name,
        qty: quantity,
        unitPrice: product.price,
        lineTotal: quantity * product.price,
      };
      setLineItems([...lineItems, newItem]);
    }

    setSelectedProductId("");
    setQuantity(1);
  };

  const handleRemoveItem = (productId: number) => {
    setLineItems(lineItems.filter(item => item.productId !== productId));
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

  const isLoading = shopsLoading || agentsLoading || productsLoading;

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 bg-card border-b border-card-border">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-md bg-primary flex items-center justify-center">
              <ShoppingCart className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-xl font-semibold text-foreground">POS System</h1>
              <p className="text-xs text-muted-foreground">Sri Lanka Shops & Agents</p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground font-mono">
            <span>{getCurrentDate()}</span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <div className="lg:col-span-3 space-y-6">
            <Card>
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Receipt className="w-5 h-5 text-primary" />
                  New Invoice
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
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
                      <SelectTrigger data-testid="select-shop" className="h-11">
                        <SelectValue placeholder="Select a shop" />
                      </SelectTrigger>
                      <SelectContent>
                        {shops.map((shop) => (
                          <SelectItem key={shop.id} value={shop.id.toString()}>
                            {shop.name} - {shop.city}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-xs font-medium uppercase tracking-wide text-muted-foreground flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5" />
                      Agent
                    </Label>
                    <Select 
                      value={selectedAgentId} 
                      onValueChange={setSelectedAgentId}
                      disabled={!selectedShopId || isLoading}
                    >
                      <SelectTrigger data-testid="select-agent" className="h-11">
                        <SelectValue placeholder={selectedShopId ? "Select an agent" : "Select shop first"} />
                      </SelectTrigger>
                      <SelectContent>
                        {filteredAgents.map((agent) => (
                          <SelectItem key={agent.id} value={agent.id.toString()}>
                            {agent.name} ({agent.phone})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="border-t border-border pt-4">
                  <Label className="text-xs font-medium uppercase tracking-wide text-muted-foreground flex items-center gap-1.5 mb-3">
                    <Package className="w-3.5 h-3.5" />
                    Add Product
                  </Label>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <div className="flex-1">
                      <Select 
                        value={selectedProductId} 
                        onValueChange={setSelectedProductId}
                        disabled={isLoading}
                      >
                        <SelectTrigger data-testid="select-product" className="h-11">
                          <SelectValue placeholder="Select a product" />
                        </SelectTrigger>
                        <SelectContent>
                          {products.map((product) => (
                            <SelectItem key={product.id} value={product.id.toString()}>
                              {product.name} - LKR {formatCurrency(product.price)} (Stock: {product.stockQty})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="w-full sm:w-28">
                      <Input
                        data-testid="input-quantity"
                        type="number"
                        min={1}
                        value={quantity}
                        onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                        placeholder="Qty"
                        className="h-11 text-right font-mono"
                      />
                    </div>
                    <Button 
                      data-testid="button-add-to-invoice"
                      onClick={handleAddToInvoice}
                      disabled={!selectedProductId || quantity <= 0}
                      className="h-11 gap-2"
                    >
                      <Plus className="w-4 h-4" />
                      Add
                    </Button>
                  </div>
                </div>

                {lineItems.length > 0 && (
                  <div className="border-t border-border pt-4">
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="text-xs uppercase tracking-wide text-muted-foreground border-b border-border">
                            <th className="text-left py-3 px-2 font-medium">Product</th>
                            <th className="text-right py-3 px-2 font-medium w-20">Qty</th>
                            <th className="text-right py-3 px-2 font-medium w-28">Unit Price</th>
                            <th className="text-right py-3 px-2 font-medium w-28">Total</th>
                            <th className="w-10"></th>
                          </tr>
                        </thead>
                        <tbody>
                          {lineItems.map((item, index) => (
                            <tr 
                              key={item.productId} 
                              className={`border-b border-border/50 ${index % 2 === 0 ? 'bg-muted/30' : ''}`}
                              data-testid={`row-line-item-${item.productId}`}
                            >
                              <td className="py-3 px-2 text-sm font-medium">{item.productName}</td>
                              <td className="py-3 px-2 text-sm text-right font-mono">{item.qty}</td>
                              <td className="py-3 px-2 text-sm text-right font-mono text-muted-foreground">
                                {formatCurrency(item.unitPrice)}
                              </td>
                              <td className="py-3 px-2 text-sm text-right font-mono font-medium">
                                {formatCurrency(item.lineTotal)}
                              </td>
                              <td className="py-3 px-1">
                                <Button
                                  data-testid={`button-remove-item-${item.productId}`}
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleRemoveItem(item.productId)}
                                  className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="mt-4 pt-4 border-t-2 border-border flex items-center justify-between">
                      <span className="text-sm font-medium text-muted-foreground">Total Amount (LKR)</span>
                      <span className="text-2xl font-bold font-mono text-foreground" data-testid="text-total-amount">
                        {formatCurrency(totalAmount)}
                      </span>
                    </div>

                    <Button
                      data-testid="button-save-invoice"
                      onClick={handleSaveInvoice}
                      disabled={createSaleMutation.isPending || !selectedShopId || !selectedAgentId}
                      className="w-full mt-4 h-12 text-base font-medium gap-2"
                    >
                      {createSaleMutation.isPending ? (
                        <>
                          <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                          Processing...
                        </>
                      ) : (
                        <>
                          <Receipt className="w-5 h-5" />
                          Save Invoice
                        </>
                      )}
                    </Button>
                  </div>
                )}

                {lineItems.length === 0 && (
                  <div className="border-t border-border pt-8 pb-4 text-center">
                    <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-muted/50 flex items-center justify-center">
                      <ShoppingCart className="w-8 h-8 text-muted-foreground/50" />
                    </div>
                    <p className="text-muted-foreground text-sm">No items added yet</p>
                    <p className="text-muted-foreground/70 text-xs mt-1">Select a product and add it to the invoice</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-2">
            <Card className="h-fit max-h-[calc(100vh-8rem)] flex flex-col">
              <CardHeader className="pb-4 flex-shrink-0">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Receipt className="w-5 h-5 text-primary" />
                  Recent Sales
                </CardTitle>
              </CardHeader>
              <CardContent className="flex-1 overflow-auto p-0">
                {salesLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                  </div>
                ) : salesData.length === 0 ? (
                  <div className="py-12 text-center">
                    <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-muted/50 flex items-center justify-center">
                      <Receipt className="w-6 h-6 text-muted-foreground/50" />
                    </div>
                    <p className="text-muted-foreground text-sm">No sales yet</p>
                  </div>
                ) : (
                  <div className="divide-y divide-border/50">
                    {salesData.map((sale) => (
                      <div 
                        key={sale.id} 
                        className="px-4 py-3 hover-elevate"
                        data-testid={`card-sale-${sale.id}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <p className="font-mono text-sm font-medium text-foreground truncate">
                              {sale.invoiceNo}
                            </p>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {sale.shopName}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              Agent: {sale.agentName}
                            </p>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <p className="font-mono text-sm font-semibold text-foreground">
                              LKR {formatCurrency(sale.totalAmount)}
                            </p>
                            <p className="text-xs text-muted-foreground mt-0.5 font-mono">
                              {sale.date}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
