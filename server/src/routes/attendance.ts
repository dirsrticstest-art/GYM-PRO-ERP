import { Router } from "express";
import { AttendanceController } from "../controllers/attendanceController";
import { authenticate } from "../middlewares/auth";
import { validate } from "../utils/validate";
import { checkInSchema, manualCheckInSchema, attendanceQuerySchema, updateAttendanceSchema } from "../validators/attendanceValidator";

const router = Router();
const c = new AttendanceController();

router.use(authenticate);

// Search & Lookup
router.get("/search", c.searchMember);

// Stats & Dashboard
router.get("/stats", c.getStats);
router.get("/today", c.getToday);
router.get("/inside", c.getCurrentInside);

// CRUD
router.get("/", validate(attendanceQuerySchema, "query"), c.list);
router.post("/check-in", validate(checkInSchema), c.checkIn);
router.post("/check-out/:memberId", c.quickCheckOut);
router.post("/:id/check-out", c.checkOut);
router.get("/member/:memberId", c.getByMember);
router.get("/:id", c.getById);
router.put("/:id", validate(updateAttendanceSchema), c.update);
router.delete("/:id", c.delete);

export { router as attendanceRouter };
