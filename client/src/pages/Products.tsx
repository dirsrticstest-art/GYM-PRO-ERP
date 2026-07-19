import { useState, useCallback, useEffect } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Search, Plus, RefreshCw, Package, X, ChevronLeft, ChevronRight, Edit2, Trash2 } from "lucide-react";
import { storeService, ProductItem, ProductCategory, Brand } from "@/services/store";

const emptyForm = { sku: "", name: "", description: "", price: 0, costPrice: undefined as number | undefined, stock: 0, minStock: 5, categoryId: "", brandId: "", unit: "piece", isActive: true, taxRate: 0 };

export function ProductsPage() {
  const [items, setItems] = useState<ProductItem[]>([]);
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ProductItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [categoryFilter, setCategoryFilter] = useState("");

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const params: any = { page, limit: 20 };
      if (search) params.search = search;
      if (categoryFilter) params.categoryId = categoryFilter;
      const [r, catRes, brandRes] = await Promise.all([
        storeService.listProducts(params),
        storeService.listCategories(),
        storeService.listBrands(),
      ]);
      setItems(r.data);
      setTotalPages(r.pagination.totalPages);
      setTotal(r.pagination.total);
      setCategories(catRes.data);
      setBrands(brandRes.data);
    } catch {} finally { setLoading(false); }
  }, [search, page, categoryFilter]);

  useEffect(() => { fetch(); }, [fetch]);

  const openCreate = () => { setEditing(null); setForm(emptyForm); setDialogOpen(true); };

  const openEdit = (item: ProductItem) => {
    setEditing(item);
    setForm({ sku: item.sku, name: item.name, description: item.description || "", price: item.price, costPrice: item.costPrice, stock: item.stock, minStock: item.minStock, categoryId: item.categoryId || "", brandId: item.brandId || "", unit: item.unit, isActive: item.isActive, taxRate: item.taxRate });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (editing) await storeService.updateProduct(editing.id, form);
      else await storeService.createProduct(form);
      setDialogOpen(false);
      fetch();
    } catch (e: any) { alert(e?.response?.data?.message || "Failed to save product"); } finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this product?")) return;
    try { await storeService.deleteProduct(id); fetch(); } catch {}
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div><h1 className="text-3xl font-bold tracking-tight">Products</h1><p className="text-muted-foreground">{total} products</p></div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={fetch}><RefreshCw className="h-4 w-4 mr-2" /> Refresh</Button>
          <Button onClick={openCreate}><Plus className="h-4 w-4 mr-2" /> Add Product</Button>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input className="pl-10" placeholder="Search products..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
            </div>
            <Select value={categoryFilter} onValueChange={(v) => { setCategoryFilter(v); setPage(1); }}>
              <SelectTrigger className="w-[180px]"><SelectValue placeholder="All Categories" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
          ) : items.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">No products found</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-muted-foreground">
                    <th className="text-left py-3 px-2 font-medium">Product</th>
                    <th className="text-left py-3 px-2 font-medium hidden md:table-cell">SKU</th>
                    <th className="text-left py-3 px-2 font-medium hidden lg:table-cell">Category</th>
                    <th className="text-right py-3 px-2 font-medium">Price</th>
                    <th className="text-right py-3 px-2 font-medium">Stock</th>
                    <th className="text-right py-3 px-2 font-medium hidden sm:table-cell">Status</th>
                    <th className="text-right py-3 px-2 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.id} className="border-b hover:bg-muted/50">
                      <td className="py-3 px-2">
                        <div className="flex items-center gap-2">
                          <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center text-lg flex-shrink-0">💪</div>
                          <div><p className="font-medium">{item.name}</p><p className="text-xs text-muted-foreground">{item.brand?.name}</p></div>
                        </div>
                      </td>
                      <td className="py-3 px-2 hidden md:table-cell text-muted-foreground">{item.sku}</td>
                      <td className="py-3 px-2 hidden lg:table-cell">{item.category?.name || "-"}</td>
                      <td className="py-3 px-2 text-right font-medium">${item.price.toFixed(2)}</td>
                      <td className="py-3 px-2 text-right">
                        <Badge variant={item.stock > item.minStock ? "secondary" : "destructive"}>{item.stock} {item.unit}</Badge>
                      </td>
                      <td className="py-3 px-2 text-right hidden sm:table-cell"><Badge variant={item.isActive ? "default" : "secondary"}>{item.isActive ? "Active" : "Inactive"}</Badge></td>
                      <td className="py-3 px-2 text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(item)}><Edit2 className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(item.id)}><Trash2 className="h-4 w-4" /></Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-4">
              <p className="text-sm text-muted-foreground">Page {page} of {totalPages}</p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}><ChevronLeft className="h-4 w-4" /></Button>
                <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}><ChevronRight className="h-4 w-4" /></Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader><DialogTitle>{editing ? "Edit Product" : "Add Product"}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2"><label className="text-sm font-medium">Name *</label><Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} /></div>
            <div><label className="text-sm font-medium">SKU *</label><Input value={form.sku} onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value }))} /></div>
            <div><label className="text-sm font-medium">Price *</label><Input type="number" step="0.01" value={form.price} onChange={(e) => setForm((f) => ({ ...f, price: parseFloat(e.target.value) || 0 }))} /></div>
            <div><label className="text-sm font-medium">Cost Price</label><Input type="number" step="0.01" value={form.costPrice || ""} onChange={(e) => setForm((f) => ({ ...f, costPrice: e.target.value ? parseFloat(e.target.value) : undefined }))} /></div>
            <div><label className="text-sm font-medium">Stock</label><Input type="number" value={form.stock} onChange={(e) => setForm((f) => ({ ...f, stock: parseInt(e.target.value) || 0 }))} /></div>
            <div><label className="text-sm font-medium">Min Stock</label><Input type="number" value={form.minStock} onChange={(e) => setForm((f) => ({ ...f, minStock: parseInt(e.target.value) || 0 }))} /></div>
            <div><label className="text-sm font-medium">Category</label>
              <Select value={form.categoryId} onValueChange={(v) => setForm((f) => ({ ...f, categoryId: v }))}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>{categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><label className="text-sm font-medium">Brand</label>
              <Select value={form.brandId} onValueChange={(v) => setForm((f) => ({ ...f, brandId: v }))}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>{brands.map((b) => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><label className="text-sm font-medium">Unit</label><Input value={form.unit} onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))} /></div>
            <div><label className="text-sm font-medium">Tax Rate (%)</label><Input type="number" step="0.1" value={form.taxRate} onChange={(e) => setForm((f) => ({ ...f, taxRate: parseFloat(e.target.value) || 0 }))} /></div>
            <div className="col-span-2"><label className="text-sm font-medium">Description</label><Input value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving || !form.name || !form.sku}>{saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null} Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
