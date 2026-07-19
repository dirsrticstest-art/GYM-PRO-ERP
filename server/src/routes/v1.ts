import { Router } from "express";
import { authRouter } from "./auth";
import { dashboardRouter } from "./dashboard";
import { memberRouter } from "./members";
import { membershipRouter } from "./memberships";
import { attendanceRouter } from "./attendance";
import { trainerRouter } from "./trainers";
import { gymClassRouter } from "./gymClasses";
import { storeRouter } from "./store";
import { inventoryRouter } from "./inventory";
import { procurementRouter } from "./procurement";
import { accountingRouter } from "./accounting";
import { crmRouter } from "./crm";
import { ecommerceRouter } from "./ecommerce";
import { healthRouter } from "./health";
import { notificationRouter } from "./notifications";
import { uploadRouter } from "./uploads";

const router = Router();

router.use("/health", healthRouter);
router.use("/auth", authRouter);
router.use("/dashboard", dashboardRouter);
router.use("/members", memberRouter);
router.use("/memberships", membershipRouter);
router.use("/attendance", attendanceRouter);
router.use("/trainers", trainerRouter);
router.use("/classes", gymClassRouter);
router.use("/store", storeRouter);
router.use("/inventory", inventoryRouter);
router.use("/procurement", procurementRouter);
router.use("/accounting", accountingRouter);
router.use("/crm", crmRouter);
router.use("/shop", ecommerceRouter);
router.use("/notifications", notificationRouter);
router.use("/uploads", uploadRouter);

export { router as v1Router };
