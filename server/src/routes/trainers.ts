import { Router } from "express";
import { TrainerController } from "../controllers/trainerController";
import { authenticate } from "../middlewares/auth";
import { validate } from "../utils/validate";
import { createTrainerSchema, updateTrainerSchema, trainerQuerySchema, createSessionSchema, updateSessionSchema, assignMemberSchema } from "../validators/trainerValidator";

const router = Router();
const c = new TrainerController();

router.use(authenticate);

// Dashboard Stats
router.get("/stats/dashboard", c.getDashboardStats);

// CRUD
router.get("/", validate(trainerQuerySchema, "query"), c.list);
router.post("/", validate(createTrainerSchema), c.create);
router.get("/:id", c.getById);
router.put("/:id", validate(updateTrainerSchema), c.update);
router.delete("/:id", c.delete);

// Trainer Stats
router.get("/:id/stats", c.getStats);

// Member Assignment
router.get("/:id/members", c.listMembers);
router.post("/:id/members", validate(assignMemberSchema), c.assignMember);
router.delete("/:id/members/:memberId", c.unassignMember);

// Private Sessions
router.get("/:id/sessions", c.listSessions);
router.post("/:id/sessions", validate(createSessionSchema), c.createSession);
router.put("/:id/sessions/:sessionId", validate(updateSessionSchema), c.updateSession);
router.delete("/:id/sessions/:sessionId", c.deleteSession);

// Schedule & Availability
router.get("/:id/schedule", c.getSchedule);
router.put("/:id/schedule", c.setSchedule);
router.put("/:id/availability", c.setAvailability);

export { router as trainerRouter };
