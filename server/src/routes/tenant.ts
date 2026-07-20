import { Router } from "express";
import { TenantController } from "../controllers/tenantController";
import { authenticate } from "../middlewares/auth";

const router = Router();
const c = new TenantController();

router.use(authenticate);

router.get("/super-admin/dashboard", c.getSuperAdminDashboard);

router.get("/companies", c.listCompanies);
router.post("/companies", c.createCompany);
router.get("/companies/:id", c.getCompany);
router.put("/companies/:id", c.updateCompany);
router.delete("/companies/:id", c.deleteCompany);

router.get("/branches", c.listBranches);
router.post("/branches", c.createBranch);
router.get("/branches/:id", c.getBranch);
router.put("/branches/:id", c.updateBranch);
router.delete("/branches/:id", c.deleteBranch);

export { router as tenantRouter };
