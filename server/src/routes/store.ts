import { Router } from "express";
import { StoreController } from "../controllers/storeController";
import { authenticate } from "../middlewares/auth";
import { validate } from "../utils/validate";
import { productQuerySchema, createProductSchema, updateProductSchema, posCheckoutSchema, saleQuerySchema, createCustomerSchema, updateCustomerSchema, customerQuerySchema, refundSchema, storeDashboardQuerySchema } from "../validators/storeValidator";

const router = Router();
const c = new StoreController();

router.use(authenticate);

router.get("/dashboard", validate(storeDashboardQuerySchema, "query"), c.getDashboardStats);
router.get("/sales-chart", validate(storeDashboardQuerySchema, "query"), c.getSalesChart);

router.get("/products/search", c.posSearch);
router.get("/products", validate(productQuerySchema, "query"), c.listProducts);
router.post("/products", validate(createProductSchema), c.createProduct);
router.get("/products/:id", c.getProduct);
router.put("/products/:id", validate(updateProductSchema), c.updateProduct);
router.delete("/products/:id", c.deleteProduct);

router.get("/categories", c.listCategories);
router.post("/categories", c.createCategory);
router.put("/categories/:id", c.updateCategory);
router.delete("/categories/:id", c.deleteCategory);

router.get("/brands", c.listBrands);
router.post("/brands", c.createBrand);
router.put("/brands/:id", c.updateBrand);
router.delete("/brands/:id", c.deleteBrand);

router.get("/customers/search", c.posSearchCustomers);
router.get("/customers", validate(customerQuerySchema, "query"), c.listCustomers);
router.post("/customers", validate(createCustomerSchema), c.createCustomer);
router.get("/customers/:id", c.getCustomer);
router.put("/customers/:id", validate(updateCustomerSchema), c.updateCustomer);
router.delete("/customers/:id", c.deleteCustomer);

router.post("/checkout", validate(posCheckoutSchema), c.checkout);

router.get("/sales", validate(saleQuerySchema, "query"), c.listSales);
router.get("/sales/:id", c.getSale);
router.post("/sales/:id/refund", validate(refundSchema), c.refundSale);

export { router as storeRouter };
