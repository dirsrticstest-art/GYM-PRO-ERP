import { Router } from "express";
import { ProcurementController } from "../controllers/procurementController";
import { authenticate } from "../middlewares/auth";
import { validate } from "../utils/validate";
import {
  createSupplierSchema, updateSupplierSchema, supplierQuerySchema,
  createContactSchema, updateContactSchema,
  createPurchaseOrderSchema, updatePurchaseOrderSchema, purchaseOrderQuerySchema,
  receiveItemsSchema, approveOrderSchema,
  createPaymentSchema, createPurchaseReturnSchema, procurementDashboardQuerySchema,
} from "../validators/procurementValidator";

const router = Router();
const c = new ProcurementController();

router.use(authenticate);

router.get("/dashboard", c.getDashboard);

router.get("/suppliers/search", c.listSuppliers);
router.get("/suppliers", validate(supplierQuerySchema, "query"), c.listSuppliers);
router.post("/suppliers", validate(createSupplierSchema), c.createSupplier);
router.get("/suppliers/:id", c.getSupplier);
router.put("/suppliers/:id", validate(updateSupplierSchema), c.updateSupplier);
router.delete("/suppliers/:id", c.deleteSupplier);

router.post("/contacts", validate(createContactSchema), c.createContact);
router.put("/contacts/:id", validate(updateContactSchema), c.updateContact);
router.delete("/contacts/:id", c.deleteContact);

router.get("/orders", validate(purchaseOrderQuerySchema, "query"), c.listPurchaseOrders);
router.post("/orders", validate(createPurchaseOrderSchema), c.createPurchaseOrder);
router.get("/orders/:id", c.getPurchaseOrder);
router.put("/orders/:id", validate(updatePurchaseOrderSchema), c.updatePurchaseOrder);
router.delete("/orders/:id", c.deletePurchaseOrder);
router.put("/orders/:id/approve", validate(approveOrderSchema), c.approveOrder);
router.put("/orders/:id/receive", validate(receiveItemsSchema), c.receiveItems);

router.get("/returns", c.listReturns);
router.post("/returns", validate(createPurchaseReturnSchema), c.createReturn);

router.get("/payments", c.listPayments);
router.post("/payments", validate(createPaymentSchema), c.createPayment);

export { router as procurementRouter };
