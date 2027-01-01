import mongoose from "mongoose";
import { sanitizeDetails } from "../utils/applicationDetails.js";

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

const storedFileSchema = new mongoose.Schema(
  { path: String, name: String, mimeType: String, size: Number },
  { _id: false }
);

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
    // Home Tax only. Null on records created before this field existed.
    homeNumber: {
      type: String,
      trim: true,
      default: null,
    },
    // Citizenship (Nagarita) only. Null on older records.
    photo: { type: storedFileSchema, default: null },
    birthCertificate: { type: storedFileSchema, default: null },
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
    // Hide legacy citizenship numbers on older birth and citizenship records.
    toJSON: {
      transform: (_doc, ret) => {
        if (ret.details) ret.details = sanitizeDetails(ret.applicationType, ret.details);
        return ret;
      },
    },
  }
);

applicationSchema.index({ citizenId: 1, status: 1 });
applicationSchema.index({ applicationType: 1, status: 1 });

const Counter = mongoose.model(
  "Counter",
  new mongoose.Schema({ _id: String, seq: Number })
);

/**
 * Generate tracking ID in format: WARD-YYYY-XXXXX (safe under concurrent requests)
 */
applicationSchema.statics.generateTrackingId = async function () {
  const key = `WARD-${new Date().getFullYear()}`;

  // Never start below IDs that already exist
  const latest = await this.findOne({ trackingId: new RegExp(`^${key}-`) })
    .sort({ trackingId: -1 })
    .lean();
  const floor = latest ? Number(latest.trackingId.split("-")[2]) : 0;
  await Counter.updateOne({ _id: key }, { $max: { seq: floor } }, { upsert: true });

  const counter = await Counter.findOneAndUpdate(
    { _id: key },
    { $inc: { seq: 1 } },
    { returnDocument: "after" }
  );
  return `${key}-${String(counter.seq).padStart(5, "0")}`;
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
