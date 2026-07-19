import { Router } from "express";
import { InventoryController } from "../controllers/inventoryController";
import { authenticate } from "../middlewares/auth";
import { validate } from "../utils/validate";
import {
  createWarehouseSchema, updateWarehouseSchema, warehouseQuerySchema,
  createZoneSchema, updateZoneSchema, createShelfSchema, updateShelfSchema,
  inventoryQuerySchema, updateInventorySchema,
  stockInSchema, stockOutSchema, adjustStockSchema, transferSchema,
  movementQuerySchema,
} from "../validators/inventoryValidator";

const router = Router();
const c = new InventoryController();

router.use(authenticate);

router.get("/dashboard", c.getDashboard);

router.get("/warehouses", validate(warehouseQuerySchema, "query"), c.listWarehouses);
router.post("/warehouses", validate(createWarehouseSchema), c.createWarehouse);
router.get("/warehouses/:id", c.getWarehouse);
router.put("/warehouses/:id", validate(updateWarehouseSchema), c.updateWarehouse);
router.delete("/warehouses/:id", c.deleteWarehouse);

router.post("/zones", validate(createZoneSchema), c.createZone);
router.put("/zones/:id", validate(updateZoneSchema), c.updateZone);
router.delete("/zones/:id", c.deleteZone);

router.post("/shelves", validate(createShelfSchema), c.createShelf);
router.put("/shelves/:id", validate(updateShelfSchema), c.updateShelf);
router.delete("/shelves/:id", c.deleteShelf);

router.get("/items", validate(inventoryQuerySchema, "query"), c.listInventory);
router.get("/items/:id", c.getInventory);
router.put("/items/:id", validate(updateInventorySchema), c.updateInventory);

router.post("/stock-in", validate(stockInSchema), c.stockIn);
router.post("/stock-out", validate(stockOutSchema), c.stockOut);
router.post("/adjust", validate(adjustStockSchema), c.adjustStock);

router.get("/transfers", c.listTransfers);
router.post("/transfers", validate(transferSchema), c.createTransfer);
router.get("/transfers/:id", c.getTransfer);

router.get("/movements", validate(movementQuerySchema, "query"), c.listMovements);

export { router as inventoryRouter };
