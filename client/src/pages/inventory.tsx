import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Plus, Pencil, Trash2, Package, Search, AlertTriangle, DollarSign, Tag } from "lucide-react";
import type { Product } from "@shared/schema";

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

interface ProductFormData {
  name: string;
  price: string;
  costPrice: string;
  stockQty: string;
  category: string;
}

const defaultFormData: ProductFormData = {
  name: "",
  price: "",
  costPrice: "",
  stockQty: "",
  category: "",
};

const PRESET_CATEGORIES = ["Groceries", "Dairy", "Beverages", "Household", "Snacks", "Personal Care", "Frozen", "Fresh"];

export default function Inventory() {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formData, setFormData] = useState<ProductFormData>(defaultFormData);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [quickPriceEdit, setQuickPriceEdit] = useState<{ id: number; price: string } | null>(null);
  const [showNewCategoryInput, setShowNewCategoryInput] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");

  const { data: products = [], isLoading: productsLoading } = useQuery<Product[]>({
    queryKey: ['/api/products'],
  });

  const { data: categories = [] } = useQuery<string[]>({
    queryKey: ['/api/categories'],
  });

  const allCategories = [...new Set([...PRESET_CATEGORIES, ...categories])];

  const createProductMutation = useMutation({
    mutationFn: async (data: ProductFormData) => {
      const response = await apiRequest('POST', '/api/products', {
        name: data.name,
        price: parseFloat(data.price),
        costPrice: data.costPrice ? parseFloat(data.costPrice) : null,
        stockQty: parseInt(data.stockQty),
        category: data.category || null,
      });
      return await response.json();
    },
    onSuccess: () => {
      toast({ title: "Product added" });
      setIsAddDialogOpen(false);
      setFormData(defaultFormData);
      queryClient.invalidateQueries({ queryKey: ['/api/products'] });
      queryClient.invalidateQueries({ queryKey: ['/api/categories'] });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to add", description: error.message, variant: "destructive" });
    },
  });

  const updateProductMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<ProductFormData> }) => {
      const payload: Record<string, unknown> = {};
      if (data.name) payload.name = data.name;
      if (data.price) payload.price = parseFloat(data.price);
      if (data.costPrice !== undefined) payload.costPrice = data.costPrice ? parseFloat(data.costPrice) : null;
      if (data.stockQty) payload.stockQty = parseInt(data.stockQty);
      if (data.category !== undefined) payload.category = data.category || null;
      
      const response = await apiRequest('PATCH', `/api/products/${id}`, payload);
      return await response.json();
    },
    onSuccess: () => {
      toast({ title: "Updated" });
      setEditingProduct(null);
      setFormData(defaultFormData);
      setQuickPriceEdit(null);
      queryClient.invalidateQueries({ queryKey: ['/api/products'] });
      queryClient.invalidateQueries({ queryKey: ['/api/categories'] });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to update", description: error.message, variant: "destructive" });
    },
  });

  const deleteProductMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest('DELETE', `/api/products/${id}`);
    },
    onSuccess: () => {
      toast({ title: "Deleted" });
      setDeleteConfirmId(null);
      queryClient.invalidateQueries({ queryKey: ['/api/products'] });
      queryClient.invalidateQueries({ queryKey: ['/api/categories'] });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to delete", description: error.message, variant: "destructive" });
    },
  });

  const handleOpenAdd = () => {
    setFormData(defaultFormData);
    setIsAddDialogOpen(true);
  };

  const handleCloseAdd = (open: boolean) => {
    if (!open) setFormData(defaultFormData);
    setIsAddDialogOpen(open);
  };

  const handleOpenEdit = (product: Product) => {
    setFormData({
      name: product.name,
      price: product.price.toString(),
      costPrice: product.costPrice?.toString() || "",
      stockQty: product.stockQty.toString(),
      category: product.category || "",
    });
    setEditingProduct(product);
  };

  const handleCloseEdit = () => {
    setFormData(defaultFormData);
    setEditingProduct(null);
  };

  const handleSubmit = () => {
    if (!formData.name || !formData.price || !formData.stockQty) {
      toast({ title: "Fill all required fields", variant: "destructive" });
      return;
    }
    if (editingProduct) {
      updateProductMutation.mutate({ id: editingProduct.id, data: formData });
    } else {
      createProductMutation.mutate(formData);
    }
  };

  const handleQuickPriceSave = () => {
    if (!quickPriceEdit) return;
    updateProductMutation.mutate({ id: quickPriceEdit.id, data: { price: quickPriceEdit.price } });
  };

  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = categoryFilter === "all" || product.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const lowStockProducts = products.filter(p => p.stockQty < 10);

  const handleAddNewCategory = () => {
    if (newCategoryName.trim()) {
      setFormData({ ...formData, category: newCategoryName.trim() });
      setNewCategoryName("");
      setShowNewCategoryInput(false);
    }
  };

  const ProductFormFields = ({ isEdit = false }: { isEdit?: boolean }) => (
    <div className="space-y-4 py-4">
      <div className="space-y-2">
        <Label>Product Name *</Label>
        <Input
          data-testid={isEdit ? "input-edit-product-name" : "input-product-name"}
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          placeholder="Enter product name"
          className="h-12 text-base"
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Cost Price (LKR)</Label>
          <Input
            data-testid={isEdit ? "input-edit-product-cost" : "input-product-cost"}
            type="number"
            value={formData.costPrice}
            onChange={(e) => setFormData({ ...formData, costPrice: e.target.value })}
            placeholder="Buying price"
            className="h-12 text-base"
          />
        </div>
        <div className="space-y-2">
          <Label>Sell Price (LKR) *</Label>
          <Input
            data-testid={isEdit ? "input-edit-product-price" : "input-product-price"}
            type="number"
            value={formData.price}
            onChange={(e) => setFormData({ ...formData, price: e.target.value })}
            placeholder="Selling price"
            className="h-12 text-base"
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label>Stock Qty *</Label>
        <Input
          data-testid={isEdit ? "input-edit-product-stock" : "input-product-stock"}
          type="number"
          value={formData.stockQty}
          onChange={(e) => setFormData({ ...formData, stockQty: e.target.value })}
          placeholder="0"
          className="h-12 text-base"
        />
      </div>
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Category</Label>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setShowNewCategoryInput(!showNewCategoryInput)}
            className="text-xs gap-1 h-7"
            data-testid="button-toggle-new-category"
          >
            <Tag className="w-3 h-3" />
            {showNewCategoryInput ? "Select Existing" : "Add New"}
          </Button>
        </div>
        
        {showNewCategoryInput ? (
          <div className="flex gap-2">
            <Input
              data-testid="input-new-category"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="Type new category name"
              className="h-12 text-base flex-1"
              onKeyDown={(e) => e.key === 'Enter' && handleAddNewCategory()}
            />
            <Button
              type="button"
              onClick={handleAddNewCategory}
              className="h-12 px-4"
              data-testid="button-add-new-category"
            >
              Add
            </Button>
          </div>
        ) : (
          <Select
            value={formData.category}
            onValueChange={(value) => setFormData({ ...formData, category: value })}
          >
            <SelectTrigger data-testid={isEdit ? "select-edit-product-category" : "select-product-category"} className="h-12 text-base">
              <SelectValue placeholder="Select category" />
            </SelectTrigger>
            <SelectContent>
              {allCategories.map((cat) => (
                <SelectItem key={cat} value={cat} className="py-3 text-base">{cat}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        
        {formData.category && (
          <p className="text-sm text-muted-foreground">
            Selected: <span className="font-medium text-primary">{formData.category}</span>
          </p>
        )}
      </div>
    </div>
  );

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Inventory</h1>
          <p className="text-sm text-muted-foreground">{products.length} products</p>
        </div>
        
        <Dialog open={isAddDialogOpen} onOpenChange={handleCloseAdd}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-product" className="gap-2 h-12 px-6" onClick={handleOpenAdd}>
              <Plus className="w-5 h-5" />
              Add Product
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Add New Product</DialogTitle>
            </DialogHeader>
            <ProductFormFields />
            <DialogFooter className="gap-2">
              <DialogClose asChild>
                <Button variant="outline" className="h-12 flex-1">Cancel</Button>
              </DialogClose>
              <Button 
                data-testid="button-submit-product"
                onClick={handleSubmit}
                disabled={createProductMutation.isPending}
                className="h-12 flex-1"
              >
                {createProductMutation.isPending ? "Adding..." : "Add"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {lowStockProducts.length > 0 && (
        <Card className="border-amber-500/50 bg-amber-500/10">
          <CardContent className="py-3 px-4 flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0" />
            <p className="text-sm">
              <span className="font-semibold text-amber-600 dark:text-amber-400">{lowStockProducts.length} low stock:</span>{' '}
              <span className="text-muted-foreground">
                {lowStockProducts.slice(0, 3).map(p => p.name).join(', ')}
                {lowStockProducts.length > 3 && ` +${lowStockProducts.length - 3} more`}
              </span>
            </p>
          </CardContent>
        </Card>
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <Input
            data-testid="input-search-products"
            placeholder="Search products..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-12 h-12 text-base"
          />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger data-testid="select-category-filter" className="w-full sm:w-48 h-12">
            <SelectValue placeholder="All Categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {categories.map((category) => (
              <SelectItem key={category} value={category}>{category}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {productsLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="w-8 h-8 border-3 border-primary/30 border-t-primary rounded-full animate-spin" />
        </div>
      ) : filteredProducts.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Package className="w-16 h-16 mx-auto text-muted-foreground/30 mb-4" />
            <p className="text-muted-foreground text-lg">No products found</p>
          </CardContent>
        </Card>
      ) : (
        <div className="border rounded-xl overflow-hidden bg-card">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Product</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground hidden sm:table-cell">Category</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground hidden md:table-cell">Cost</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Sell</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground hidden lg:table-cell">Profit</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Stock</th>
                  <th className="text-center px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredProducts.map((product) => (
                  <tr key={product.id} className="hover:bg-muted/30" data-testid={`row-product-${product.id}`}>
                    <td className="px-4 py-3">
                      <span className="font-medium text-foreground">{product.name}</span>
                    </td>
                    <td className="px-4 py-3 hidden sm:table-cell">
                      <span className="text-sm text-muted-foreground">{product.category || "—"}</span>
                    </td>
                    <td className="px-4 py-3 text-right hidden md:table-cell">
                      <span className="font-mono text-sm text-muted-foreground">
                        {product.costPrice ? `Rs.${formatCurrency(product.costPrice)}` : "—"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => setQuickPriceEdit({ id: product.id, price: product.price.toString() })}
                        className="font-mono text-sm font-semibold text-primary hover:underline"
                        data-testid={`button-quick-price-${product.id}`}
                      >
                        Rs.{formatCurrency(product.price)}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right hidden lg:table-cell">
                      {product.costPrice ? (
                        <span className="font-mono text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                          Rs.{formatCurrency(product.price - product.costPrice)}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className={`font-mono text-sm font-semibold ${product.stockQty < 10 ? 'text-amber-600 dark:text-amber-400' : 'text-foreground'}`}>
                        {product.stockQty}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1">
                        <Dialog open={editingProduct?.id === product.id} onOpenChange={(open) => !open && handleCloseEdit()}>
                          <DialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleOpenEdit(product)}
                              data-testid={`button-edit-product-${product.id}`}
                              className="h-10 w-10"
                            >
                              <Pencil className="w-4 h-4" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-md">
                            <DialogHeader>
                              <DialogTitle>Edit Product</DialogTitle>
                            </DialogHeader>
                            <ProductFormFields isEdit />
                            <DialogFooter className="gap-2">
                              <DialogClose asChild>
                                <Button variant="outline" className="h-12 flex-1">Cancel</Button>
                              </DialogClose>
                              <Button
                                data-testid="button-save-product"
                                onClick={handleSubmit}
                                disabled={updateProductMutation.isPending}
                                className="h-12 flex-1"
                              >
                                {updateProductMutation.isPending ? "Saving..." : "Save"}
                              </Button>
                            </DialogFooter>
                          </DialogContent>
                        </Dialog>

                        <Dialog open={deleteConfirmId === product.id} onOpenChange={(open) => !open && setDeleteConfirmId(null)}>
                          <DialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setDeleteConfirmId(product.id)}
                              className="h-10 w-10 text-muted-foreground hover:text-destructive"
                              data-testid={`button-delete-product-${product.id}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Delete "{product.name}"?</DialogTitle>
                            </DialogHeader>
                            <p className="py-4 text-muted-foreground">This cannot be undone.</p>
                            <DialogFooter className="gap-2">
                              <DialogClose asChild>
                                <Button variant="outline" className="h-12 flex-1">Cancel</Button>
                              </DialogClose>
                              <Button
                                variant="destructive"
                                data-testid="button-confirm-delete"
                                onClick={() => deleteProductMutation.mutate(product.id)}
                                disabled={deleteProductMutation.isPending}
                                className="h-12 flex-1"
                              >
                                Delete
                              </Button>
                            </DialogFooter>
                          </DialogContent>
                        </Dialog>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Dialog open={!!quickPriceEdit} onOpenChange={(open) => !open && setQuickPriceEdit(null)}>
        <DialogContent className="max-w-xs">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-primary" />
              Quick Price Update
            </DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <Label className="text-muted-foreground mb-2 block">New Price (LKR)</Label>
            <Input
              type="number"
              value={quickPriceEdit?.price || ""}
              onChange={(e) => quickPriceEdit && setQuickPriceEdit({ ...quickPriceEdit, price: e.target.value })}
              className="h-14 text-2xl text-center font-mono"
              data-testid="input-quick-price"
              autoFocus
            />
          </div>
          <DialogFooter className="gap-2">
            <DialogClose asChild>
              <Button variant="outline" className="flex-1 h-12">Cancel</Button>
            </DialogClose>
            <Button onClick={handleQuickPriceSave} className="flex-1 h-12" data-testid="button-save-quick-price">
              Update Price
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
