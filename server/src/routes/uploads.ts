import { Router } from "express";
import { UploadController, upload } from "../controllers/uploadController";
import { authenticate } from "../middlewares/auth";

const router = Router();
const c = new UploadController();

router.use(authenticate);

router.post("/", upload.single("file"), c.uploadFile);
router.post("/multiple", upload.array("files", 10), c.uploadMultiple);
router.delete("/:filename", c.deleteFile);

export { router as uploadRouter };
