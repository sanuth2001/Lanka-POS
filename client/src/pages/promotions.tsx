import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Gift, Plus, Trash2, Edit2, Package } from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Product, PromotionWithProduct } from "@shared/schema";

export default function Promotions() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPromo, setEditingPromo] = useState<PromotionWithProduct | null>(null);
  const [selectedProductId, setSelectedProductId] = useState<string>("");
  const [buyQty, setBuyQty] = useState("");
  const [freeQty, setFreeQty] = useState("");

  const { data: promotions = [], isLoading } = useQuery<PromotionWithProduct[]>({
    queryKey: ['/api/promotions'],
  });

  const { data: products = [] } = useQuery<Product[]>({
    queryKey: ['/api/products'],
  });

  const createMutation = useMutation({
    mutationFn: async (data: { productId: number; buyQty: number; freeQty: number }) => {
      return apiRequest('POST', '/api/promotions', {
        product_id: data.productId,
        buy_qty: data.buyQty,
        free_qty: data.freeQty,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/promotions'] });
      toast({ title: "Promotion created successfully" });
      resetForm();
    },
    onError: () => {
      toast({ title: "Failed to create promotion", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: { id: number; updates: Record<string, unknown> }) => {
      return apiRequest('PATCH', `/api/promotions/${data.id}`, data.updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/promotions'] });
      toast({ title: "Promotion updated" });
      resetForm();
    },
    onError: () => {
      toast({ title: "Failed to update promotion", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest('DELETE', `/api/promotions/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/promotions'] });
      toast({ title: "Promotion deleted" });
    },
    onError: () => {
      toast({ title: "Failed to delete promotion", variant: "destructive" });
    },
  });

  const resetForm = () => {
    setDialogOpen(false);
    setEditingPromo(null);
    setSelectedProductId("");
    setBuyQty("");
    setFreeQty("");
  };

  const handleSubmit = () => {
    const productId = parseInt(selectedProductId);
    const buy = parseInt(buyQty);
    const free = parseInt(freeQty);

    if (isNaN(productId) || isNaN(buy) || isNaN(free)) {
      toast({ title: "Please fill all fields correctly", variant: "destructive" });
      return;
    }

    if (buy < 1 || free < 1) {
      toast({ title: "Quantities must be at least 1", variant: "destructive" });
      return;
    }

    if (editingPromo) {
      updateMutation.mutate({
        id: editingPromo.id,
        updates: { productId, buyQty: buy, freeQty: free },
      });
    } else {
      createMutation.mutate({ productId, buyQty: buy, freeQty: free });
    }
  };

  const openEdit = (promo: PromotionWithProduct) => {
    setEditingPromo(promo);
    setSelectedProductId(promo.productId.toString());
    setBuyQty(promo.buyQty.toString());
    setFreeQty(promo.freeQty.toString());
    setDialogOpen(true);
  };

  const toggleActive = (promo: PromotionWithProduct) => {
    updateMutation.mutate({
      id: promo.id,
      updates: { isActive: promo.isActive === 1 ? 0 : 1 },
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="w-8 h-8 border-3 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Gift className="w-7 h-7 text-primary" />
            Free Item Promotions
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Set up "Buy X Get Y Free" deals for your products
          </p>
        </div>

        <Dialog open={dialogOpen} onOpenChange={(open) => {
          if (!open) resetForm();
          setDialogOpen(open);
        }}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-promotion">
              <Plus className="w-4 h-4 mr-2" />
              Add Promotion
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingPromo ? "Edit Promotion" : "Create New Promotion"}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label>Select Product</Label>
                <Select value={selectedProductId} onValueChange={setSelectedProductId}>
                  <SelectTrigger data-testid="select-product">
                    <SelectValue placeholder="Choose a product" />
                  </SelectTrigger>
                  <SelectContent>
                    {products.map((product) => (
                      <SelectItem key={product.id} value={product.id.toString()}>
                        {product.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Buy Quantity</Label>
                  <Input
                    type="number"
                    min="1"
                    placeholder="e.g. 20"
                    value={buyQty}
                    onChange={(e) => setBuyQty(e.target.value)}
                    data-testid="input-buy-qty"
                  />
                  <p className="text-xs text-muted-foreground">
                    Customer buys this many
                  </p>
                </div>

                <div className="space-y-2">
                  <Label>Free Quantity</Label>
                  <Input
                    type="number"
                    min="1"
                    placeholder="e.g. 1"
                    value={freeQty}
                    onChange={(e) => setFreeQty(e.target.value)}
                    data-testid="input-free-qty"
                  />
                  <p className="text-xs text-muted-foreground">
                    Gets this many free
                  </p>
                </div>
              </div>

              <div className="bg-muted/50 p-4 rounded-lg">
                <p className="text-sm font-medium text-center">
                  {selectedProductId && buyQty && freeQty ? (
                    <>
                      Buy <span className="text-primary font-bold">{buyQty}</span>{" "}
                      {products.find(p => p.id.toString() === selectedProductId)?.name || "items"},{" "}
                      Get <span className="text-emerald-600 font-bold">{freeQty} FREE</span>
                    </>
                  ) : (
                    <span className="text-muted-foreground">
                      Fill in the details above to see your promotion
                    </span>
                  )}
                </p>
              </div>

              <div className="flex gap-2 pt-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={resetForm}
                >
                  Cancel
                </Button>
                <Button
                  className="flex-1"
                  onClick={handleSubmit}
                  disabled={createMutation.isPending || updateMutation.isPending}
                  data-testid="button-save-promotion"
                >
                  {editingPromo ? "Update" : "Create"} Promotion
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {promotions.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Gift className="w-12 h-12 mx-auto text-muted-foreground/50 mb-4" />
            <h3 className="text-lg font-medium mb-2">No Promotions Yet</h3>
            <p className="text-muted-foreground mb-4">
              Create your first "Buy X Get Y Free" promotion to attract customers
            </p>
            <Button onClick={() => setDialogOpen(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Create First Promotion
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {promotions.map((promo) => (
            <Card
              key={promo.id}
              className={promo.isActive === 1 ? "" : "opacity-60"}
              data-testid={`promo-card-${promo.id}`}
            >
              <CardContent className="p-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <Package className="w-6 h-6 text-primary" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold">{promo.productName}</h3>
                      <Badge
                        variant={promo.isActive === 1 ? "default" : "secondary"}
                        className="text-xs"
                      >
                        {promo.isActive === 1 ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      Buy <span className="font-bold text-foreground">{promo.buyQty}</span>,
                      Get <span className="font-bold text-emerald-600">{promo.freeQty} FREE</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2">
                      <Label htmlFor={`active-${promo.id}`} className="text-xs text-muted-foreground">
                        Active
                      </Label>
                      <Switch
                        id={`active-${promo.id}`}
                        checked={promo.isActive === 1}
                        onCheckedChange={() => toggleActive(promo)}
                        data-testid={`switch-active-${promo.id}`}
                      />
                    </div>

                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => openEdit(promo)}
                      data-testid={`button-edit-${promo.id}`}
                    >
                      <Edit2 className="w-4 h-4" />
                    </Button>

                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => deleteMutation.mutate(promo.id)}
                      className="text-destructive hover:text-destructive"
                      data-testid={`button-delete-${promo.id}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Card className="bg-gradient-to-r from-emerald-500/10 to-emerald-500/5 border-emerald-500/20">
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
            <Gift className="w-5 h-5" />
            How It Works
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>
            When a customer purchases the required quantity, the free items are automatically added to their bill.
          </p>
          <ul className="list-disc list-inside space-y-1">
            <li>Free items show as Rs.0 on the invoice</li>
            <li>Stock is deducted for both paid and free items</li>
            <li>Promotion can be applied multiple times (e.g., buy 40 = get 2 free)</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
