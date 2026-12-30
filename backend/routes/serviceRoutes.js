import express from "express";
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
import {
  uploadMultiple,
  handleUploadError,
} from "../middleware/uploadMiddleware.js";

const router = express.Router();

router.use(protect);

const citizenRouter = express.Router();
citizenRouter.use(authorize("citizen"));

citizenRouter.post(
  "/applications",
  uploadMultiple("attachments", 5),
  handleUploadError,
  validate(applicationSchema),
  submitApplication
);

citizenRouter.post(
  "/applications/draft",
  uploadMultiple("attachments", 5),
  handleUploadError,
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
  uploadMultiple("attachments", 5),
  handleUploadError,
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
router.use(citizenRouter);

export default router;
