import mongoose from "mongoose";

const timelineSchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    note: { type: String, trim: true, maxlength: 1000, default: "" },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: true },
);

const jobApplicationSchema = new mongoose.Schema(
  {
    jobId: { type: mongoose.Schema.Types.ObjectId, ref: "Job", required: true, index: true },
    applicantId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    resumeUrl: { type: String, trim: true, maxlength: 1000, default: "" },
    coverLetter: { type: String, trim: true, maxlength: 5000, default: "" },
    contactEmail: { type: String, required: true, lowercase: true, trim: true, maxlength: 254 },
    contactPhone: { type: String, trim: true, maxlength: 50, default: "" },
    profileSnapshot: { type: mongoose.Schema.Types.Mixed, default: {} },
    status: {
      type: String,
      enum: ["submitted", "reviewing", "shortlisted", "interview", "offer", "rejected", "withdrawn"],
      default: "submitted",
      index: true,
    },
    timeline: { type: [timelineSchema], default: [] },
  },
  { timestamps: true },
);

jobApplicationSchema.index({ jobId: 1, applicantId: 1 }, { unique: true });

export default mongoose.model("JobApplication", jobApplicationSchema);
