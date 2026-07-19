import { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import { AppError } from "../utils/AppError";
import multer from "multer";
import path from "path";
import fs from "fs";

const uploadDir = path.resolve(__dirname, "../../uploads");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => cb(null, `${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_")}`),
});

export const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = /jpeg|jpg|png|gif|webp|pdf|doc|docx/;
    const ext = allowed.test(path.extname(file.originalname).toLowerCase());
    const mime = allowed.test(file.mimetype);
    if (ext || mime) cb(null, true);
    else cb(new Error("Only images and documents are allowed"));
  },
});

export class UploadController {
  public uploadFile = asyncHandler(async (req: Request, res: Response) => {
    if (!req.file) throw new AppError("No file uploaded", 400);
    const url = `/uploads/${req.file.filename}`;
    res.status(201).json({ success: true, data: { url, filename: req.file.filename, size: req.file.size, mimetype: req.file.mimetype } });
  });

  public uploadMultiple = asyncHandler(async (req: Request, res: Response) => {
    if (!req.files || !Array.isArray(req.files) || req.files.length === 0) throw new AppError("No files uploaded", 400);
    const files = (req.files as Express.Multer.File[]).map((f) => ({ url: `/uploads/${f.filename}`, filename: f.filename, size: f.size, mimetype: f.mimetype }));
    res.status(201).json({ success: true, data: files });
  });

  public deleteFile = asyncHandler(async (req: Request, res: Response) => {
    const { filename } = req.params;
    const filePath = path.join(uploadDir, filename);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    res.json({ success: true, message: "File deleted" });
  });
}
