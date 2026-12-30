import Application, { getServiceFee } from "../models/Application.js";
import Notification from "../models/Notification.js";

const generateTransactionId = (method) => {
  const prefix = method === "Khalti" ? "KHL" : method === "eSewa" ? "ESW" : "CSH";
  return `${prefix}-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
};

const walletNumberPattern = /^(97|98)\d{8}$/;

/**
 * Parse details if sent as JSON string (multipart form-data).
 */
const parseDetails = (details) => {
  if (typeof details === "string") {
    try {
      return JSON.parse(details);
    } catch {
      return null;
    }
  }
  return details;
};

/**
 * @route   POST /api/services/applications
 * @desc    Submit a new citizen service application
 * @access  Private (citizen)
 */
export const submitApplication = async (req, res) => {
  try {
    const details = parseDetails(req.body.details);

    if (!details || typeof details !== "object" || Array.isArray(details)) {
      return res.status(400).json({
        success: false,
        message: "Details must be a valid object",
      });
    }

    const trackingId = await Application.generateTrackingId();

    const attachments = req.files
      ? req.files.map((f) => `/uploads/${f.filename}`)
      : [];

    const application = await Application.create({
      citizenId: req.user._id,
      applicationType: req.body.applicationType,
      trackingId,
      details,
      attachments,
      status: "Pending",
      amount: getServiceFee(req.body.applicationType),
      paymentStatus: "Unpaid",
    });

    await Notification.create({
      citizenId: req.user._id,
      title: "Application Submitted",
      message: `Your ${req.body.applicationType} application (${trackingId}) has been submitted. Please complete payment of NPR ${application.amount}.`,
    });

    return res.status(201).json({
      success: true,
      message: "Application submitted successfully",
      data: { application },
    });
  } catch (error) {
    console.error("Submit application error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while submitting application",
    });
  }
};

/**
 * @route   POST /api/services/applications/draft
 * @desc    Save application as draft (Pending, editable)
 * @access  Private (citizen)
 */
export const saveApplication = async (req, res) => {
  try {
    const details = parseDetails(req.body.details) || {};

    const trackingId = await Application.generateTrackingId();

    const attachments = req.files
      ? req.files.map((f) => `/uploads/${f.filename}`)
      : [];

    const application = await Application.create({
      citizenId: req.user._id,
      applicationType: req.body.applicationType,
      trackingId,
      details,
      attachments,
      status: "Pending",
      remarks: "Draft / saved for later",
      amount: getServiceFee(req.body.applicationType),
      paymentStatus: "Unpaid",
    });

    return res.status(201).json({
      success: true,
      message: "Application saved successfully",
      data: { application },
    });
  } catch (error) {
    console.error("Save application error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while saving application",
    });
  }
};

/**
 * @route   PUT /api/services/applications/:id
 * @desc    Edit own Pending application
 * @access  Private (citizen)
 */
export const editApplication = async (req, res) => {
  try {
    const application = await Application.findOne({
      _id: req.params.id,
      citizenId: req.user._id,
      isDeleted: false,
    });

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found",
      });
    }

    if (application.status !== "Pending" || application.paymentStatus !== "Unpaid") {
      return res.status(400).json({
        success: false,
        message: "Only unpaid Pending applications can be edited",
      });
    }

    if (req.body.details !== undefined) {
      const details = parseDetails(req.body.details);
      if (!details || typeof details !== "object" || Array.isArray(details)) {
        return res.status(400).json({
          success: false,
          message: "Details must be a valid object",
        });
      }
      application.details = details;
    }

    if (req.body.applicationType) {
      application.applicationType = req.body.applicationType;
      application.amount = getServiceFee(req.body.applicationType);
    }

    if (req.files?.length) {
      const newFiles = req.files.map((f) => `/uploads/${f.filename}`);
      application.attachments = [...application.attachments, ...newFiles];
    }

    await application.save();

    return res.status(200).json({
      success: true,
      message: "Application updated successfully",
      data: { application },
    });
  } catch (error) {
    console.error("Edit application error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while updating application",
    });
  }
};

/**
 * @route   DELETE /api/services/applications/:id
 * @desc    Soft-delete own application
 * @access  Private (citizen)
 */
export const deleteApplication = async (req, res) => {
  try {
    const application = await Application.findOne({
      _id: req.params.id,
      citizenId: req.user._id,
      isDeleted: false,
    });

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found",
      });
    }

    if (application.status === "Approved" || application.paymentStatus !== "Unpaid") {
      return res.status(400).json({
        success: false,
        message: "Approved or paid applications cannot be deleted",
      });
    }

    application.isDeleted = true;
    await application.save();

    return res.status(200).json({
      success: true,
      message: "Application deleted successfully",
    });
  } catch (error) {
    console.error("Delete application error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while deleting application",
    });
  }
};

/**
 * @route   GET /api/services/track/:trackingId
 * @desc    Track application by tracking ID (WARD-YYYY-XXXXX)
 * @access  Private (citizen — own applications)
 */
export const trackByApplicationId = async (req, res) => {
  try {
    const application = await Application.findOne({
      trackingId: req.params.trackingId.toUpperCase(),
      isDeleted: false,
    }).populate("citizenId", "name email");

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found",
      });
    }

    // Citizens can only track their own; staff can track any (Member 2 scope)
    if (
      req.user.role === "citizen" &&
      application.citizenId._id.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: "You can only track your own applications",
      });
    }

    return res.status(200).json({
      success: true,
      data: { application },
    });
  } catch (error) {
    console.error("Track by application ID error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while tracking application",
    });
  }
};

/**
 * @route   GET /api/services/my-applications
 * @desc    List logged-in citizen's applications (optional ?status=)
 * @access  Private (citizen)
 */
export const trackByCitizenId = async (req, res) => {
  try {
    const filter = {
      citizenId: req.user._id,
      isDeleted: false,
    };

    if (req.query.status) {
      filter.status = req.query.status;
    }

    if (req.query.applicationType) {
      filter.applicationType = req.query.applicationType;
    }

    const applications = await Application.find(filter).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: applications.length,
      data: { applications },
    });
  } catch (error) {
    console.error("Track by citizen ID error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching applications",
    });
  }
};

/**
 * @route   GET /api/services/applications/:id
 * @desc    Get single application by MongoDB _id
 * @access  Private (citizen — own)
 */
export const getApplicationById = async (req, res) => {
  try {
    const application = await Application.findOne({
      _id: req.params.id,
      citizenId: req.user._id,
      isDeleted: false,
    });

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: { application },
    });
  } catch (error) {
    console.error("Get application error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching application",
    });
  }
};

/**
 * @route   POST /api/services/applications/:id/pay
 * @desc    Pay an application fee with eSewa, Khalti, or Cash
 * @access  Private (citizen)
 */
export const payApplication = async (req, res) => {
  try {
    const { method, walletNumber } = req.body;

    const application = await Application.findOne({
      _id: req.params.id,
      citizenId: req.user._id,
      isDeleted: false,
    });

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found",
      });
    }

    if (application.status === "Rejected") {
      return res.status(400).json({ success: false, message: "Rejected applications cannot be paid" });
    }

    if (application.paymentStatus === "Paid") {
      return res.status(400).json({
        success: false,
        message: "This application is already paid",
      });
    }

    if (application.paymentStatus === "Pending") {
      return res.status(400).json({
        success: false,
        message: "Cash payment is already pending confirmation at the ward office",
      });
    }

    if (!application.amount) {
      application.amount = getServiceFee(application.applicationType);
    }

    if (method === "Cash") {
      application.paymentMethod = "Cash";
      application.paymentStatus = "Pending";
      application.transactionId = generateTransactionId("Cash");
      await application.save();

      await Notification.create({
        citizenId: req.user._id,
        title: "Cash Payment Requested",
        message: `Pay NPR ${application.amount} at the ward office for ${application.trackingId}. Bring this tracking ID.`,
      });

      return res.status(200).json({
        success: true,
        message: "Cash payment selected. Please pay at the ward office.",
        data: { application },
      });
    }

    if (!walletNumberPattern.test(String(walletNumber || ""))) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid 10-digit wallet number starting with 97 or 98",
      });
    }

    application.paymentMethod = method;
    application.paymentStatus = "Paid";
    application.transactionId = generateTransactionId(method);
    application.paidAt = new Date();
    application.details = {
      ...(application.details || {}),
      walletNumber,
    };
    await application.save();

    await Notification.create({
      citizenId: req.user._id,
      title: "Payment Successful",
      message: `NPR ${application.amount} paid via ${method} for ${application.trackingId}. Transaction ID: ${application.transactionId}.`,
    });

    return res.status(200).json({
      success: true,
      message: `${method} payment successful`,
      data: { application },
    });
  } catch (error) {
    console.error("Pay application error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while processing payment",
    });
  }
};

/**
 * @route   GET /api/services/staff/applications
 * @desc    List applications for staff (optional paymentStatus)
 * @access  Private (employee, admin)
 */
export const listStaffApplications = async (req, res) => {
  try {
    const filter = { isDeleted: false };

    if (req.query.paymentStatus) {
      filter.paymentStatus = req.query.paymentStatus;
    }

    if (req.query.status) {
      filter.status = req.query.status;
    }

    const applications = await Application.find(filter)
      .populate("citizenId", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: applications.length,
      data: { applications },
    });
  } catch (error) {
    console.error("List staff applications error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching applications",
    });
  }
};

/**
 * @route   PUT /api/services/staff/applications/:id/confirm-payment
 * @desc    Confirm a pending cash payment
 * @access  Private (employee, admin)
 */
export const confirmCashPayment = async (req, res) => {
  try {
    const application = await Application.findOne({
      _id: req.params.id,
      isDeleted: false,
    });

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found",
      });
    }

    if (application.paymentMethod !== "Cash" || application.paymentStatus !== "Pending") {
      return res.status(400).json({
        success: false,
        message: "Only pending cash payments can be confirmed",
      });
    }

    application.paymentStatus = "Paid";
    application.paidAt = new Date();
    await application.save();

    await Notification.create({
      citizenId: application.citizenId,
      title: "Cash Payment Confirmed",
      message: `Your cash payment of NPR ${application.amount} for ${application.trackingId} has been confirmed.`,
    });

    return res.status(200).json({
      success: true,
      message: "Cash payment confirmed",
      data: { application },
    });
  } catch (error) {
    console.error("Confirm cash payment error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while confirming payment",
    });
  }
};

/**
 * @route   PUT /api/services/staff/applications/:id/status
 * @desc    Approve or reject a citizen application
 * @access  Private (employee, admin)
 */
export const updateApplicationStatus = async (req, res) => {
  try {
    const { status, remarks } = req.body;

    const application = await Application.findOne({
      _id: req.params.id,
      isDeleted: false,
    });

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found",
      });
    }

    if (application.status !== "Pending") {
      return res.status(400).json({ success: false, message: "Application already decided" });
    }
    if (status === "Approved" && application.paymentStatus !== "Paid") {
      return res.status(400).json({ success: false, message: "Payment not received yet" });
    }

    application.status = status;
    if (remarks !== undefined) {
      application.remarks = remarks;
    }
    await application.save();

    await Notification.create({
      citizenId: application.citizenId,
      title: `Application ${status}`,
      message: `Your ${application.applicationType} application (${application.trackingId}) has been ${status.toLowerCase()}.${
        remarks ? ` Remarks: ${remarks}` : ""
      }`,
    });

    return res.status(200).json({
      success: true,
      message: `Application ${status.toLowerCase()}`,
      data: { application },
    });
  } catch (error) {
    console.error("Update application status error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while updating application status",
    });
  }
};
