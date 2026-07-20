import { Router } from "express";
import { SecurityController } from "../controllers/securityController";
import { authenticate } from "../middlewares/auth";

const router = Router();
const c = new SecurityController();

router.use(authenticate);

router.get("/audit-logs", c.listAuditLogs);
router.get("/audit-logs/summary", c.getAuditSummary);
router.get("/login-attempts", c.listLoginAttempts);

router.post("/backups", c.createBackup);
router.get("/backups", c.listBackups);
router.post("/backups/:filename/restore", c.restoreBackup);
router.delete("/backups/:filename", c.deleteBackup);

router.get("/system-status", c.getSystemStatus);

export { router as securityRouter };
