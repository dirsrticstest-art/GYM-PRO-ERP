import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Plus, Trash2, ArrowLeft, ShoppingCart } from "lucide-react";
import { procurementService, Supplier } from "@/services/procurement";
import { inventoryService } from "@/services/inventory";

export function NewPurchaseOrderPage() {
  const navigate = useNavigate();
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [supplierId, setSupplierId] = useState("");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<{ productId: string; productName: string; quantity: number; unitCost: number }[]>([]);

  useEffect(() => {
    Promise.all([
      procurementService.listSuppliers({ limit: 100 }),
      inventoryService.listInventory({ limit: 200 }),
    ]).then(([sRes, iRes]) => { setSuppliers(sRes.data); setProducts(iRes.data.map((i: any) => ({ id: i.productId, name: i.product.name, sku: i.product.sku }))); });
  }, []);

  const addItem = () => setItems((prev) => [...prev, { productId: "", productName: "", quantity: 1, unitCost: 0 }]);

  const updateItem = (idx: number, field: string, value: any) => {
    setItems((prev) => prev.map((item, i) => {
      if (i !== idx) return item;
      const updated = { ...item, [field]: value };
      if (field === "productId") {
        const prod = products.find((p) => p.id === value);
        if (prod) updated.productName = `${prod.name} (${prod.sku})`;
      }
      return updated;
    }));
  };

  const removeItem = (idx: number) => setItems((prev) => prev.filter((_, i) => i !== idx));

  const handleSubmit = async () => {
    if (!supplierId || items.length === 0) return;
    setSaving(true);
    try {
      const r = await procurementService.createOrder({
        supplierId, notes: notes || undefined,
        items: items.map((item) => ({ productId: item.productId, quantity: item.quantity, unitCost: item.unitCost })),
      });
      navigate(`/procurement/orders/${r.data.id}`);
    } catch (e: any) { alert(e?.response?.data?.message || "Failed"); } finally { setSaving(false); }
  };

  const subtotal = items.reduce((sum, item) => sum + item.quantity * item.unitCost, 0);
  const tax = Math.round(subtotal * 0.14 * 100) / 100;
  const total = subtotal + tax;

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={() => navigate("/procurement/orders")}><ArrowLeft className="h-4 w-4 mr-2" /> Back</Button>
        <h1 className="text-2xl font-bold">New Purchase Order</h1>
      </div>

      <Card>
        <CardHeader><CardTitle>Order Details</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div><label className="text-sm font-medium">Supplier *</label>
            <Select value={supplierId} onValueChange={setSupplierId}>
              <SelectTrigger><SelectValue placeholder="Select supplier" /></SelectTrigger>
              <SelectContent>{suppliers.map((s) => <SelectItem key={s.id} value={s.id}>{s.name} ({s.code})</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div><label className="text-sm font-medium">Notes</label><Input value={notes} onChange={(e) => setNotes(e.target.value)} /></div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Items</CardTitle>
          <Button size="sm" variant="outline" onClick={addItem}><Plus className="h-4 w-4 mr-2" /> Add Item</Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {items.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">No items added yet</div>
          ) : items.map((item, idx) => (
            <div key={idx} className="flex items-center gap-3 p-3 rounded-lg border">
              <div className="flex-1">
                <Select value={item.productId} onValueChange={(v) => updateItem(idx, "productId", v)}>
                  <SelectTrigger><SelectValue placeholder="Select product" /></SelectTrigger>
                  <SelectContent>{products.map((p: any) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <Input type="number" className="w-20" placeholder="Qty" min="1" value={item.quantity} onChange={(e) => updateItem(idx, "quantity", parseInt(e.target.value) || 0)} />
              <Input type="number" className="w-24" placeholder="Cost" step="0.01" value={item.unitCost} onChange={(e) => updateItem(idx, "unitCost", parseFloat(e.target.value) || 0)} />
              <p className="w-20 text-right font-medium">${(item.quantity * item.unitCost).toFixed(2)}</p>
              <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => removeItem(idx)}><Trash2 className="h-4 w-4" /></Button>
            </div>
          ))}
          {items.length > 0 && (
            <div className="space-y-1 text-sm pt-3 border-t">
              <div className="flex justify-between"><span>Subtotal</span><span>${subtotal.toFixed(2)}</span></div>
              <div className="flex justify-between"><span>Tax (14%)</span><span>${tax.toFixed(2)}</span></div>
              <div className="flex justify-between font-bold text-base"><span>Total</span><span>${total.toFixed(2)}</span></div>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex justify-end gap-3">
        <Button variant="outline" onClick={() => navigate("/procurement/orders")}>Cancel</Button>
        <Button onClick={handleSubmit} disabled={saving || !supplierId || items.length === 0}>
          <ShoppingCart className="h-4 w-4 mr-2" /> Create Order
        </Button>
      </div>
    </motion.div>
  );
}
