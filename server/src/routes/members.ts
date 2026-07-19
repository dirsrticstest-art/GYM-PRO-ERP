import { Router } from "express";
import { MemberController } from "../controllers/memberController";
import { authenticate } from "../middlewares/auth";
import { validate } from "../utils/validate";
import {
  createMemberSchema,
  updateMemberSchema,
  memberQuerySchema,
  createBodyStatSchema,
} from "../validators/memberValidator";

const router = Router();
const controller = new MemberController();

router.use(authenticate);

router.get("/", validate(memberQuerySchema, "query"), controller.list);
router.post("/", validate(createMemberSchema, "body"), controller.create);
router.get("/search", controller.search);
router.get("/:id", controller.getById);
router.put("/:id", validate(updateMemberSchema, "body"), controller.update);
router.delete("/:id", controller.delete);
router.post("/:id/body-stats", validate(createBodyStatSchema, "body"), controller.addBodyStat);
router.get("/:id/body-stats", controller.getBodyStats);
router.delete("/body-stats/:statId", controller.deleteBodyStat);

export { router as memberRouter };
