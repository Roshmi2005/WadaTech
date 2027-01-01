import mongoose from "mongoose";

export const POST_TYPES = ["notice", "event"];

/** A notice or event published by ward staff. Visible to all signed-in users. */
const postSchema = new mongoose.Schema(
  {
    type: { type: String, enum: POST_TYPES, required: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    // Calendar date (YYYY-MM-DD), stored as text to avoid timezone shifts.
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    description: { type: String, trim: true, maxlength: 1000, default: "" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

postSchema.index({ type: 1, createdAt: -1 });

export default mongoose.model("Post", postSchema);
