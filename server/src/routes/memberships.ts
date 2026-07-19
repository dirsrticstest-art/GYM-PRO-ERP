import { Router } from "express";
import { MembershipController } from "../controllers/membershipController";
import { authenticate } from "../middlewares/auth";
import { validate } from "../utils/validate";
import {
  createPlanSchema, updatePlanSchema,
  createMembershipSchema, updateMembershipSchema,
  renewMembershipSchema, freezeMembershipSchema,
  createCouponSchema, updateCouponSchema,
} from "../validators/membershipValidator";

const router = Router();
const c = new MembershipController();

router.use(authenticate);

// Plans
router.get("/plans", c.listPlans);
router.get("/plans/:id", c.getPlan);
router.post("/plans", validate(createPlanSchema), c.createPlan);
router.put("/plans/:id", validate(updatePlanSchema), c.updatePlan);
router.delete("/plans/:id", c.archivePlan);

// Memberships
router.get("/", c.list);
router.post("/", validate(createMembershipSchema), c.create);
router.get("/:id", c.getById);
router.put("/:id", validate(updateMembershipSchema), c.update);
router.delete("/:id", c.delete);

// Membership Actions
router.post("/:id/renew", validate(renewMembershipSchema), c.renew);
router.post("/:id/freeze", validate(freezeMembershipSchema), c.freeze);
router.post("/:id/unfreeze", c.unfreeze);
router.post("/:id/cancel", c.cancel);
router.post("/:id/upgrade", c.upgrade);
router.post("/:id/downgrade", c.downgrade);

// Payments
router.get("/:id/payments", c.listPayments);
router.post("/:id/payments", c.addPayment);

// Coupons
router.get("/coupons/list", c.listCoupons);
router.post("/coupons", validate(createCouponSchema), c.createCoupon);
router.put("/coupons/:id", validate(updateCouponSchema), c.updateCoupon);
router.delete("/coupons/:id", c.deleteCoupon);
router.get("/coupons/validate", c.validateCoupon);

export { router as membershipRouter };
