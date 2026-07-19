import { Router } from "express";
import { DashboardController } from "../controllers/dashboardController";
import { authenticate } from "../middlewares/auth";

const router = Router();
const controller = new DashboardController();

router.use(authenticate);

router.get("/summary", controller.getSummary);
router.get("/revenue-chart", controller.getRevenueChart);
router.get("/attendance-chart", controller.getAttendanceChart);
router.get("/recent-activities", controller.getRecentActivities);
router.get("/top-products", controller.getTopProducts);
router.get("/upcoming-renewals", controller.getUpcomingRenewals);
router.get("/inventory-alerts", controller.getInventoryAlerts);

export { router as dashboardRouter };
