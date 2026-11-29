import mongoose from "mongoose";

const experienceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    company: { type: String, required: true, trim: true, maxlength: 120 },
    employmentType: { type: String, trim: true, maxlength: 50 },
    location: { type: String, trim: true, maxlength: 120 },
    startDate: { type: Date, required: true },
    endDate: { type: Date, default: null },
    current: { type: Boolean, default: false },
    description: { type: String, trim: true, maxlength: 2000 },
  },
  { _id: true },
);

const educationSchema = new mongoose.Schema(
  {
    school: { type: String, required: true, trim: true, maxlength: 160 },
    degree: { type: String, trim: true, maxlength: 120 },
    fieldOfStudy: { type: String, trim: true, maxlength: 120 },
    startYear: { type: Number, min: 1900, max: 2200 },
    endYear: { type: Number, min: 1900, max: 2200 },
    description: { type: String, trim: true, maxlength: 1000 },
  },
  { _id: true },
);

const certificationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 160 },
    issuer: { type: String, trim: true, maxlength: 160 },
    issuedAt: { type: Date, default: null },
    expiresAt: { type: Date, default: null },
    credentialId: { type: String, trim: true, maxlength: 160 },
    credentialUrl: { type: String, trim: true, maxlength: 500 },
  },
  { _id: true },
);

const professionalProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    headline: { type: String, trim: true, maxlength: 220, default: "" },
    about: { type: String, trim: true, maxlength: 2600, default: "" },
    location: { type: String, trim: true, maxlength: 120, default: "" },
    industry: { type: String, trim: true, maxlength: 120, default: "" },
    website: { type: String, trim: true, maxlength: 500, default: "" },
    bannerUrl: { type: String, trim: true, maxlength: 500, default: "" },
    skills: {
      type: [{ type: String, trim: true, maxlength: 80 }],
      default: [],
      validate: [(items) => items.length <= 50, "A profile supports up to 50 skills."],
    },
    languages: {
      type: [{ type: String, trim: true, maxlength: 80 }],
      default: [],
    },
    experience: { type: [experienceSchema], default: [] },
    education: { type: [educationSchema], default: [] },
    certifications: { type: [certificationSchema], default: [] },
    openToWork: { type: Boolean, default: false },
    providingServices: { type: Boolean, default: false },
    visibility: {
      type: String,
      enum: ["public", "connections", "private"],
      default: "public",
    },
  },
  { timestamps: true },
);

professionalProfileSchema.index({ headline: "text", about: "text", skills: "text" });

export default mongoose.model("ProfessionalProfile", professionalProfileSchema);
