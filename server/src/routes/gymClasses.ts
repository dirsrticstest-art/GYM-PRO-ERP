import { Router } from "express";
import { GymClassController } from "../controllers/gymClassController";
import { authenticate } from "../middlewares/auth";
import { validate } from "../utils/validate";
import { createClassSchema, updateClassSchema, createSessionSchema, updateSessionSchema, classQuerySchema, sessionQuerySchema, bookingQuerySchema } from "../validators/gymClassValidator";

const router = Router();
const c = new GymClassController();

router.use(authenticate);

// Dashboard Stats (must be before /:id)
router.get("/stats/dashboard", c.getDashboardStats);

// Bookings (must be before /:id)
router.get("/bookings", validate(bookingQuerySchema, "query"), c.listBookings);

// Class CRUD
router.get("/", validate(classQuerySchema, "query"), c.listClasses);
router.post("/", validate(createClassSchema), c.createClass);
router.get("/:id", c.getClass);
router.put("/:id", validate(updateClassSchema), c.updateClass);
router.delete("/:id", c.deleteClass);

// Sessions
router.get("/sessions/list", validate(sessionQuerySchema, "query"), c.listSessions);
router.post("/sessions", validate(createSessionSchema), c.createSession);
router.get("/sessions/:id", c.getSession);
router.put("/sessions/:id", validate(updateSessionSchema), c.updateSession);
router.delete("/sessions/:id", c.deleteSession);

// Booking actions (after /:id to capture classId)
router.post("/:id/book", c.bookSession);
router.delete("/:id/bookings/:bookingId", c.cancelBooking);

export { router as gymClassRouter };
