import mongoose from "mongoose";

const APPLICATION_TYPES = [
  "Birth Certificate",
  "Death Certificate",
  "Marriage Certificate",
  "Migration Certificate",
  "Recommendation Letter",
  "Character Certificate",
  "Home Tax",
  "Nagarita",
  "NID",
];

const APPLICATION_STATUS = ["Pending", "Approved", "Rejected"];

const PAYMENT_STATUS = ["Unpaid", "Pending", "Paid"];
const PAYMENT_METHODS = ["eSewa", "Khalti", "Cash"];

const SERVICE_FEES = {
  "Birth Certificate": 100,
  "Death Certificate": 100,
  "Marriage Certificate": 200,
  "Migration Certificate": 150,
  "Recommendation Letter": 50,
  "Character Certificate": 100,
  "Home Tax": 500,
  "Nagarita": 50,
  "NID": 100,
};

export const getServiceFee = (applicationType) =>
  SERVICE_FEES[applicationType] ?? 100;

const applicationSchema = new mongoose.Schema(
  {
    citizenId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Citizen ID is required"],
      index: true,
    },
    applicationType: {
      type: String,
      enum: {
        values: APPLICATION_TYPES,
        message: `Application type must be one of: ${APPLICATION_TYPES.join(", ")}`,
      },
      required: [true, "Application type is required"],
    },
    trackingId: {
      type: String,
      unique: true,
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: APPLICATION_STATUS,
      default: "Pending",
    },
    details: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    attachments: {
      type: [String],
      default: [],
    },
    remarks: {
      type: String,
      default: "",
    },
    amount: {
      type: Number,
      default: 0,
      min: 0,
    },
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUS,
      default: "Unpaid",
      index: true,
    },
    paymentMethod: {
      type: String,
      enum: [...PAYMENT_METHODS, ""],
      default: "",
    },
    transactionId: {
      type: String,
      default: "",
    },
    paidAt: {
      type: Date,
      default: null,
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

applicationSchema.index({ citizenId: 1, status: 1 });
applicationSchema.index({ applicationType: 1, status: 1 });

/**
 * Generate tracking ID in format: WARD-YYYY-XXXXX
 */
applicationSchema.statics.generateTrackingId = async function () {
  const year = new Date().getFullYear();
  const prefix = `WARD-${year}-`;

  const latest = await this.findOne({
    trackingId: new RegExp(`^${prefix}`),
  })
    .sort({ trackingId: -1 })
    .select("trackingId")
    .lean();

  let nextNum = 1;
  if (latest?.trackingId) {
    const parts = latest.trackingId.split("-");
    const lastNum = parseInt(parts[2], 10);
    if (!Number.isNaN(lastNum)) {
      nextNum = lastNum + 1;
    }
  }

  return `${prefix}${String(nextNum).padStart(5, "0")}`;
};

const Application = mongoose.model("Application", applicationSchema);

export {
  APPLICATION_TYPES,
  APPLICATION_STATUS,
  PAYMENT_STATUS,
  PAYMENT_METHODS,
  SERVICE_FEES,
};
export default Application;
