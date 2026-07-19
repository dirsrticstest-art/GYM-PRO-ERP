import { Router } from "express";
import { NotificationController } from "../controllers/notificationController";
import { authenticate } from "../middlewares/auth";

const router = Router();
const c = new NotificationController();

router.use(authenticate);

router.get("/", c.list);
router.get("/unread-count", c.getUnreadCount);
router.put("/:id/read", c.markRead);
router.put("/read-all", c.markAllRead);
router.delete("/:id", c.delete);

export { router as notificationRouter };
