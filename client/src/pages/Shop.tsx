import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Loader2, Search, ShoppingCart, Star, Package, Filter } from "lucide-react";
import { shopService } from "@/services/shop";

export function ShopPage() {
  const navigate = useNavigate();
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [cartCount] = useState(() => { try { return JSON.parse(localStorage.getItem("shopCart") || "[]").length; } catch { return 0; } });

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const params: any = { limit: 20 };
      if (search) params.search = search;
      if (categoryFilter) params.categoryId = categoryFilter;
      const [pRes, cRes] = await Promise.all([shopService.listProducts(params), shopService.listCategories()]);
      setProducts(pRes.data);
      setCategories(cRes.data);
    } catch {} finally { setLoading(false); }
  }, [search, categoryFilter]);

  useEffect(() => { fetch(); }, [fetch]);

  const cartItems = JSON.parse(localStorage.getItem("shopCart") || "[]");
  const totalItems = cartItems.reduce((s: number, i: any) => s + i.quantity, 0);

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div><h1 className="text-3xl font-bold tracking-tight">Online Store</h1><p className="text-muted-foreground">Supplements & gym equipment</p></div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => navigate("/shop/cart")} className="relative">
            <ShoppingCart className="h-4 w-4 mr-2" /> Cart
            {totalItems > 0 && <Badge className="ml-1 h-5 w-5 p-0 flex items-center justify-center">{totalItems}</Badge>}
          </Button>
          {localStorage.getItem("shopToken") ? (
            <Button variant="outline" onClick={() => navigate("/shop/account")}>My Account</Button>
          ) : (
            <Button onClick={() => navigate("/shop/login")}>Sign In</Button>
          )}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input className="pl-10" placeholder="Search products..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="w-[180px] rounded-md border border-input bg-background px-3 py-2 text-sm" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
          <option value="">All Categories</option>
          {categories.map((c: any) => <option key={c.id} value={c.id}>{c.name} ({c._count?.products || 0})</option>)}
        </select>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
      ) : products.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">No products found</div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {products.map((product: any) => (
            <Card key={product.id} className="cursor-pointer hover:border-primary transition-colors overflow-hidden" onClick={() => navigate(`/shop/products/${product.id}`)}>
              <div className="aspect-square bg-muted flex items-center justify-center text-4xl">💪</div>
              <CardContent className="p-3 space-y-1">
                <p className="text-xs text-muted-foreground truncate">{product.category?.name}</p>
                <p className="font-medium text-sm line-clamp-2 h-10">{product.name}</p>
                <div className="flex items-center gap-1 text-amber-500">
                  {product.avgRating > 0 && <><Star className="h-3 w-3 fill-current" /><span className="text-xs text-muted-foreground">{product.avgRating}</span></>}
                </div>
                <div className="flex items-center justify-between">
                  <p className="font-bold text-primary">${product.price.toFixed(2)}</p>
                  <Badge variant={product.stock > 5 ? "secondary" : "destructive"} className="text-xs">{product.stock > 0 ? "In Stock" : "Out"}</Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </motion.div>
  );
}
