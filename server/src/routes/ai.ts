import { Router } from "express";
import { AIController } from "../controllers/aiController";
import { authenticate } from "../middlewares/auth";

const router = Router();
const c = new AIController();

router.use(authenticate);

router.get("/dashboard", c.getDashboard);
router.get("/membership-predictions", c.getMembershipPredictions);
router.get("/inventory-forecast", c.getInventoryForecast);
router.get("/churn-analysis", c.getChurnAnalysis);
router.get("/recommendations", c.getRecommendations);

export { router as aiRouter };
