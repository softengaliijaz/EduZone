import mongoose from "mongoose";

const jobSchema = new mongoose.Schema(
  {
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    companyName: { type: String, required: true, trim: true, maxlength: 160 },
    companyLogoUrl: { type: String, trim: true, maxlength: 1000, default: "" },
    location: { type: String, trim: true, maxlength: 160, default: "" },
    workplaceType: {
      type: String,
      enum: ["on-site", "hybrid", "remote"],
      default: "on-site",
      index: true,
    },
    employmentType: {
      type: String,
      enum: ["full-time", "part-time", "contract", "temporary", "internship", "volunteer"],
      default: "full-time",
      index: true,
    },
    seniorityLevel: {
      type: String,
      enum: ["internship", "entry", "associate", "mid-senior", "director", "executive"],
      default: "entry",
    },
    description: { type: String, required: true, trim: true, maxlength: 12000 },
    requirements: { type: [String], default: [] },
    skills: { type: [String], default: [] },
    salaryMin: { type: Number, min: 0, default: null },
    salaryMax: { type: Number, min: 0, default: null },
    salaryCurrency: { type: String, trim: true, uppercase: true, maxlength: 3, default: "USD" },
    applicationMethod: { type: String, enum: ["eduzone", "external"], default: "eduzone" },
    externalApplyUrl: { type: String, trim: true, maxlength: 1000, default: "" },
    status: { type: String, enum: ["draft", "published", "closed"], default: "published", index: true },
    applicantsCount: { type: Number, min: 0, default: 0 },
    expiresAt: { type: Date, default: null },
  },
  { timestamps: true },
);

jobSchema.index({ title: "text", companyName: "text", description: "text", skills: "text" });
jobSchema.index({ status: 1, createdAt: -1 });

export default mongoose.model("Job", jobSchema);
