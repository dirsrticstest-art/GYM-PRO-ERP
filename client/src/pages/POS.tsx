import { useState, useCallback, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Loader2, Search, Plus, Minus, Trash2, ShoppingCart, User, CreditCard, X, Barcode, Percent, Check, Printer } from "lucide-react";
import { storeService, ProductItem, CartItem, CustomerItem } from "@/services/store";

const emptyForm = { customerId: "", customerName: "", discount: 0, couponCode: "", notes: "", paymentMethod: "CASH" };

export function POSPage() {
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [customerOpen, setCustomerOpen] = useState(false);
  const [customerSearch, setCustomerSearch] = useState("");
  const [customers, setCustomers] = useState<CustomerItem[]>([]);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState<{ invoiceNo: string } | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerItem | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const doSearch = useCallback(async (q: string) => {
    if (q.length < 1) { setProducts([]); return; }
    setLoading(true);
    try { const r = await storeService.searchProducts(q); setProducts(r.data); } catch {} finally { setLoading(false); }
  }, []);

  useEffect(() => { const t = setTimeout(() => doSearch(search), 300); return () => clearTimeout(t); }, [search, doSearch]);

  const searchCustomers = useCallback(async (q: string) => {
    if (q.length < 1) { setCustomers([]); return; }
    try { const r = await storeService.searchCustomers(q); setCustomers(r.data); } catch {} 
  }, []);

  useEffect(() => { const t = setTimeout(() => searchCustomers(customerSearch), 300); return () => clearTimeout(t); }, [customerSearch, searchCustomers]);

  const addToCart = (product: ProductItem) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.productId === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) return prev;
        return prev.map((item) => item.productId === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { productId: product.id, product, quantity: 1, price: product.price }];
    });
  };

  const updateQty = (productId: string, delta: number) => {
    setCart((prev) => prev.map((item) => {
      if (item.productId !== productId) return item;
      const newQty = item.quantity + delta;
      if (newQty <= 0) return null;
      if (newQty > item.product.stock) return item;
      return { ...item, quantity: newQty };
    }).filter(Boolean) as CartItem[]);
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.productId !== productId));
  };

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const discount = form.discount || 0;
  const taxable = subtotal - discount;
  const tax = Math.round(taxable * 0.14 * 100) / 100;
  const grandTotal = Math.round((taxable + tax) * 100) / 100;
  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handleCheckout = async () => {
    setSaving(true);
    try {
      const payments = [{ method: form.paymentMethod, amount: grandTotal }];
      const r = await storeService.checkout({
        customerId: selectedCustomer?.id,
        items: cart.map((item) => ({ productId: item.productId, quantity: item.quantity, price: item.price })),
        payments,
        discount: form.discount,
        couponCode: form.couponCode || undefined,
        notes: form.notes || undefined,
      });
      setSuccess({ invoiceNo: r.data.invoiceNo });
      setCart([]);
      setForm(emptyForm);
      setSelectedCustomer(null);
      setCheckoutOpen(false);
    } catch (e: any) {
      alert(e?.response?.data?.message || "Checkout failed");
    } finally { setSaving(false); }
  };

  if (success) {
    return (
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-center min-h-[60vh]">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6 text-center space-y-4">
            <div className="mx-auto h-16 w-16 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center">
              <Check className="h-8 w-8 text-green-600" />
            </div>
            <h2 className="text-2xl font-bold">Payment Successful!</h2>
            <p className="text-muted-foreground">Invoice: {success.invoiceNo}</p>
            <div className="flex gap-2 justify-center">
              <Button onClick={() => setSuccess(null)}>New Sale</Button>
              <Button variant="outline" onClick={() => window.print()}>
                <Printer className="h-4 w-4 mr-2" /> Print Receipt
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="h-[calc(100vh-8rem)]">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 h-full">
        <div className="lg:col-span-2 flex flex-col gap-4">
          <Card className="flex-shrink-0">
            <CardContent className="p-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input ref={searchRef} placeholder="Search products by name, SKU, or barcode..." className="pl-10 h-12 text-lg" value={search} onChange={(e) => setSearch(e.target.value)} autoFocus />
                <kbd className="absolute right-3 top-1/2 -translate-y-1/2 hidden md:inline-flex h-6 items-center gap-1 rounded border bg-muted px-1.5 text-xs text-muted-foreground">
                  <Barcode className="h-3 w-3" /> Scan
                </kbd>
              </div>
            </CardContent>
          </Card>

          <ScrollArea className="flex-1">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 p-1">
              {loading ? (
                <div className="col-span-full flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
              ) : products.length === 0 && search.length > 0 ? (
                <div className="col-span-full text-center py-12 text-muted-foreground">No products found</div>
              ) : products.length === 0 ? (
                <div className="col-span-full text-center py-12 text-muted-foreground">Search for products to start selling</div>
              ) : products.map((product) => {
                const inCart = cart.find((c) => c.productId === product.id);
                return (
                  <Card key={product.id} className={`cursor-pointer hover:border-primary transition-colors ${inCart ? "border-primary ring-1 ring-primary" : ""}`} onClick={() => addToCart(product)}>
                    <CardContent className="p-3 space-y-2">
                      <div className="aspect-square rounded-lg bg-muted flex items-center justify-center text-3xl">💪</div>
                      <div>
                        <p className="font-medium text-sm line-clamp-2">{product.name}</p>
                        <p className="text-xs text-muted-foreground">{product.sku}</p>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-primary">${product.price.toFixed(2)}</span>
                        <Badge variant={product.stock > 5 ? "secondary" : "destructive"} className="text-xs">{product.stock}</Badge>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </ScrollArea>
        </div>

        <Card className="flex flex-col h-full">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingCart className="h-5 w-5" />
                Cart
              </div>
              <Badge variant="secondary" className="text-sm">{itemCount} items</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col p-0">
            <ScrollArea className="flex-1 px-6">
              {cart.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-40 text-muted-foreground">
                  <ShoppingCart className="h-8 w-8 mb-2" />
                  <p className="text-sm">Cart is empty</p>
                </div>
              ) : cart.map((item) => (
                <div key={item.productId} className="flex items-center gap-3 py-2 border-b last:border-0">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{item.product.name}</p>
                    <p className="text-xs text-muted-foreground">${item.price.toFixed(2)} each</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => updateQty(item.productId, -1)} disabled={item.quantity <= 1}><Minus className="h-3 w-3" /></Button>
                    <span className="w-8 text-center text-sm font-medium">{item.quantity}</span>
                    <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => updateQty(item.productId, 1)} disabled={item.quantity >= item.product.stock}><Plus className="h-3 w-3" /></Button>
                  </div>
                  <p className="w-20 text-right font-medium text-sm">${(item.price * item.quantity).toFixed(2)}</p>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => removeFromCart(item.productId)}><X className="h-3 w-3" /></Button>
                </div>
              ))}
            </ScrollArea>

            <div className="px-6 py-4 space-y-2 border-t bg-muted/50">
              <div className="flex justify-between text-sm"><span>Subtotal</span><span>${subtotal.toFixed(2)}</span></div>
              <div className="flex justify-between text-sm"><span>Discount</span><span className="text-destructive">-${discount.toFixed(2)}</span></div>
              <div className="flex justify-between text-sm"><span>Tax (14%)</span><span>${tax.toFixed(2)}</span></div>
              <Separator />
              <div className="flex justify-between text-lg font-bold"><span>Total</span><span>${grandTotal.toFixed(2)}</span></div>
            </div>

            <div className="p-4 space-y-2">
              {selectedCustomer && (
                <div className="flex items-center justify-between text-sm bg-muted rounded-lg px-3 py-2">
                  <span><User className="h-3 w-3 inline mr-1" />{selectedCustomer.firstName} {selectedCustomer.lastName}</span>
                  <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => { setSelectedCustomer(null); setForm((f) => ({ ...f, customerId: "" })); }}><X className="h-3 w-3" /></Button>
                </div>
              )}
              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" size="sm" onClick={() => setCustomerOpen(true)} disabled={!!selectedCustomer}>
                  <User className="h-4 w-4 mr-2" /> Customer
                </Button>
                <Button variant="outline" size="sm" onClick={() => { const d = prompt("Discount amount:"); if (d) setForm((f) => ({ ...f, discount: parseFloat(d) || 0 })); }}>
                  <Percent className="h-4 w-4 mr-2" /> Discount
                </Button>
              </div>
              <Button className="w-full h-12 text-lg" disabled={cart.length === 0} onClick={() => setCheckoutOpen(true)}>
                <CreditCard className="h-5 w-5 mr-2" /> Checkout ${grandTotal.toFixed(2)}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <Dialog open={checkoutOpen} onOpenChange={setCheckoutOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Payment</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="text-center"><p className="text-3xl font-bold">${grandTotal.toFixed(2)}</p><p className="text-sm text-muted-foreground">Total Amount</p></div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Payment Method</label>
              <Select value={form.paymentMethod} onValueChange={(v) => setForm((f) => ({ ...f, paymentMethod: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="CASH">Cash</SelectItem>
                  <SelectItem value="VISA">Visa</SelectItem>
                  <SelectItem value="WALLET">Wallet</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {form.paymentMethod === "CASH" && (
              <div className="space-y-2">
                <label className="text-sm font-medium">Amount Received</label>
                <Input type="number" placeholder="Enter cash amount" onChange={(e) => {
                  const cash = parseFloat(e.target.value) || 0;
                  const change = cash - grandTotal;
                }} />
              </div>
            )}
            <div className="space-y-2">
              <label className="text-sm font-medium">Notes (optional)</label>
              <Input placeholder="Order notes..." value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setCheckoutOpen(false)}>Cancel</Button>
            <Button onClick={handleCheckout} disabled={saving}>{saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <CreditCard className="h-4 w-4 mr-2" />} Complete Payment</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={customerOpen} onOpenChange={setCustomerOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Select Customer</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <Input placeholder="Search customers..." value={customerSearch} onChange={(e) => setCustomerSearch(e.target.value)} autoFocus />
            <ScrollArea className="h-48">
              {customers.map((c) => (
                <div key={c.id} className="flex items-center justify-between p-2 rounded-lg hover:bg-muted cursor-pointer" onClick={() => { setSelectedCustomer(c); setCustomerOpen(false); }}>
                  <div><p className="font-medium">{c.firstName} {c.lastName}</p><p className="text-xs text-muted-foreground">{c.email || c.phone}</p></div>
                  <Badge variant="secondary">{c.visitCount} visits</Badge>
                </div>
              ))}
              {customers.length === 0 && customerSearch.length > 0 && <p className="text-sm text-muted-foreground text-center py-4">No customers found</p>}
            </ScrollArea>
            <Button variant="outline" className="w-full" onClick={() => { setSelectedCustomer(null); setCustomerOpen(false); }}>Walk-in Customer</Button>
          </div>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
