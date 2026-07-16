import fs from "fs";
import path from "path";
import multer from "multer";
import { AppError } from "../errors/AppError.js";

const uploadsRoot = path.join(process.cwd(), "Uploads");
const allowedFolders = new Set(["buyer_profile", "farmer_profile", "farmer_product"]);

function ensureFolder(folder) {
  if (!allowedFolders.has(folder)) throw new AppError("Invalid upload folder", 400);
  const folderPath = path.join(uploadsRoot, folder);
  fs.mkdirSync(folderPath, { recursive: true });
  return folderPath;
}

function fileNameFor(folder, originalName) {
  const ext = path.extname(originalName || "").toLowerCase();
  const safeExt = ext && ext.length <= 8 ? ext : ".jpg";
  return `${folder}-${Date.now()}-${Math.round(Math.random() * 1e9)}${safeExt}`;
}

export function createImageUpload(folder) {
  const targetDir = ensureFolder(folder);
  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, targetDir),
    filename: (_req, file, cb) => cb(null, fileNameFor(folder, file.originalname)),
  });

  return multer({
    storage,
    limits: { fileSize: 2 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      if (!file.mimetype.startsWith("image/")) return cb(new AppError("Only image files are allowed", 400));
      cb(null, true);
    },
  });
}

export function toPublicUploadPath(folder, fileName) {
  return `/uploads/${folder}/${fileName}`;
}
