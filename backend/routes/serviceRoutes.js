import express from "express";
import mongoose from "mongoose";
import { fileURLToPath } from "url";
import Application from "../models/Application.js";
import {
  submitApplication,
  saveApplication,
  editApplication,
  deleteApplication,
  trackByApplicationId,
  trackByCitizenId,
  getApplicationById,
  payApplication,
  listStaffApplications,
  confirmCashPayment,
  updateApplicationStatus,
  getStaffApplication,
  listUsers,
} from "../controllers/serviceController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
import validate from "../middleware/validate.js";
import {
  applicationSchema,
  editApplicationSchema,
  mongoIdParamSchema,
  paymentSchema,
  staffApplicationStatusSchema,
} from "../middleware/schemas.js";
import { uploadApplicationFiles } from "../middleware/uploadMiddleware.js";

const router = express.Router();

router.use(protect);

const citizenRouter = express.Router();
citizenRouter.use(authorize("citizen"));

citizenRouter.post(
  "/applications",
  uploadApplicationFiles,
  validate(applicationSchema),
  submitApplication
);

citizenRouter.post(
  "/applications/draft",
  uploadApplicationFiles,
  validate(applicationSchema),
  saveApplication
);

citizenRouter.get("/my-applications", trackByCitizenId);

citizenRouter.get("/track/:trackingId", trackByApplicationId);

citizenRouter.get(
  "/applications/:id",
  validate(mongoIdParamSchema, "params"),
  getApplicationById
);

citizenRouter.post(
  "/applications/:id/pay",
  validate(mongoIdParamSchema, "params"),
  validate(paymentSchema),
  payApplication
);

citizenRouter.put(
  "/applications/:id",
  validate(mongoIdParamSchema, "params"),
  uploadApplicationFiles,
  validate(editApplicationSchema),
  editApplication
);

citizenRouter.delete(
  "/applications/:id",
  validate(mongoIdParamSchema, "params"),
  deleteApplication
);

const staffRouter = express.Router();
staffRouter.use(authorize("employee", "admin"));
staffRouter.get("/applications", listStaffApplications);
staffRouter.get("/applications/:id", validate(mongoIdParamSchema, "params"), getStaffApplication);
staffRouter.get("/users", authorize("admin"), listUsers);
staffRouter.put(
  "/applications/:id/confirm-payment",
  validate(mongoIdParamSchema, "params"),
  confirmCashPayment
);
staffRouter.put(
  "/applications/:id/status",
  validate(mongoIdParamSchema, "params"),
  validate(staffApplicationStatusSchema),
  updateApplicationStatus
);

router.use("/staff", staffRouter);

// Attachments: only the owner or ward staff. Register before citizenRouter.
router.get("/applications/:id/files/:name", async (req, res, next) => {
  try {
    const { id, name } = req.params;
    const doc = mongoose.isValidObjectId(id) && (await Application.findById(id));
    const allowed =
      doc && (doc.citizenId.equals(req.user._id) || ["employee", "admin"].includes(req.user.role));
    if (!allowed || doc.isDeleted || !doc.attachments.includes(`/uploads/${name}`))
      return res.sendStatus(404);
    res.set("X-Content-Type-Options", "nosniff");
    res.set("Cache-Control", "private, no-store");
    res.sendFile(name, { root: fileURLToPath(new URL("../uploads", import.meta.url)) });
  } catch (err) {
    next(err);
  }
});
router.use(citizenRouter);

export default router;
