import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const uploadsDir = path.join(__dirname, "..", "uploads");

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const EXT = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "application/pdf": ".pdf",
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const ext = EXT[file.mimetype] || ".bin";
    const base = path
      .parse(file.originalname).name
      .replace(/[^a-zA-Z0-9_-]/g, "_")
      .slice(0, 50);
    cb(null, `${base}-${uniqueSuffix}${ext}`);
  },
});

const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
  "application/pdf",
];

const fileFilter = (_req, file, cb) => {
  if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new Error("Invalid file type. Only images (JPEG, PNG, WebP, GIF) and PDFs are allowed."),
      false
    );
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
  },
});

/** Single file: field name "file" or "profilePicture" */
export const uploadSingle = (fieldName = "file") => upload.single(fieldName);

/** Multiple files: field name "attachments", max 5 */
export const uploadMultiple = (fieldName = "attachments", maxCount = 5) =>
  upload.array(fieldName, maxCount);

/**
 * Multer error handler — use after upload middleware in routes.
 */
export const handleUploadError = (err, _req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({
        success: false,
        message: "File too large. Maximum size is 5 MB.",
      });
    }
    if (err.code === "LIMIT_FILE_COUNT") {
      return res.status(400).json({
        success: false,
        message: "Too many files uploaded.",
      });
    }
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }

  if (err) {
    return res.status(400).json({
      success: false,
      message: err.message || "File upload failed",
    });
  }

  next();
};

const PARTY_PHOTO_FIELDS = ["malePhoto", "femalePhoto", "photo"];
const PARTY_DOC_FIELDS = ["maleDocuments", "femaleDocuments", "birthCertificate"];
const PHOTO_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const DOCUMENT_TYPES = [...PHOTO_TYPES, "application/pdf"];

/** Identify a file from its leading bytes. */
const sniffType = (filePath) => {
  const head = Buffer.alloc(12);
  const fd = fs.openSync(filePath, "r");
  try {
    fs.readSync(fd, head, 0, 12, 0);
  } finally {
    fs.closeSync(fd);
  }
  if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return "image/jpeg";
  if (head.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])))
    return "image/png";
  if (head.toString("latin1", 0, 4) === "RIFF" && head.toString("latin1", 8, 12) === "WEBP")
    return "image/webp";
  if (head.toString("latin1", 0, 5) === "%PDF-") return "application/pdf";
  return null;
};

export const removeUploads = (paths = []) => {
  paths.forEach((stored) =>
    fs.rm(path.join(uploadsDir, path.basename(stored)), { force: true }, () => {})
  );
};

const applicationUpload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 19 },
  fileFilter: (req, file, cb) => {
    if (PARTY_PHOTO_FIELDS.includes(file.fieldname)) {
      return PHOTO_TYPES.includes(file.mimetype)
        ? cb(null, true)
        : cb(new Error("Photos must be JPEG, PNG or WebP images."));
    }
    if (PARTY_DOC_FIELDS.includes(file.fieldname)) {
      return DOCUMENT_TYPES.includes(file.mimetype)
        ? cb(null, true)
        : cb(new Error("Documents must be PDF, JPEG, PNG or WebP files."));
    }
    return fileFilter(req, file, cb);
  },
}).fields([
  { name: "attachments", maxCount: 5 },
  ...PARTY_PHOTO_FIELDS.map((name) => ({ name, maxCount: 1 })),
  ...PARTY_DOC_FIELDS.map((name) => ({ name, maxCount: name === "birthCertificate" ? 1 : 5 })),
]);

/** Multipart handling for applications, including marriage and citizenship files. */
export const uploadApplicationFiles = (req, res, next) =>
  applicationUpload(req, res, (err) => {
    if (err) return handleUploadError(err, req, res, next);
    const files = req.files || {};
    const all = Object.values(files).flat().map((file) => file.filename);

    for (const field of [...PARTY_PHOTO_FIELDS, ...PARTY_DOC_FIELDS]) {
      for (const file of files[field] || []) {
        const actual = sniffType(file.path);
        const declared = file.mimetype === "image/jpg" ? "image/jpeg" : file.mimetype;
        if (actual !== declared) {
          removeUploads(all);
          return res.status(400).json({
            success: false,
            message: `"${file.originalname}" is not a valid ${declared.split("/")[1].toUpperCase()} file.`,
          });
        }
        file.mimetype = actual;
      }
    }

    // Drop files from any request that ends in an error.
    if (all.length) {
      res.on("finish", () => {
        if (res.statusCode >= 400) removeUploads(all);
      });
    }
    next();
  });

export default upload;
