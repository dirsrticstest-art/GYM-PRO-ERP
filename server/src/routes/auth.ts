import { Router } from "express";
import { AuthController } from "../controllers/authController";
import { authenticate } from "../middlewares/auth";

const router = Router();
const controller = new AuthController();

router.post("/register", controller.register);
router.post("/login", controller.login);
router.post("/refresh", controller.refreshToken);
router.post("/forgot-password", controller.forgotPassword);
router.post("/reset-password", controller.resetPassword);

router.use(authenticate);
router.post("/logout", controller.logout);
router.get("/me", controller.getMe);
router.put("/profile", controller.updateProfile);
router.put("/change-password", controller.changePassword);

export { router as authRouter };
