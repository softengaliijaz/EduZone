import mongoose from "mongoose";
import Job from "../models/job.model.js";
import JobApplication from "../models/job-application.model.js";
import SavedJob from "../models/saved-job.model.js";
import ProfessionalProfile from "../models/professional-profile.model.js";
import Notification from "../models/notifications.model.js";
import { catchAsyncHandler } from "../middlewares/error_middleware.js";

const isObjectId = (value) => mongoose.Types.ObjectId.isValid(value);
const cleanText = (value, maxLength) =>
  typeof value === "string" ? value.trim().slice(0, maxLength) : "";
const cleanList = (value, limit = 30) =>
  Array.isArray(value)
    ? [...new Set(value.map((item) => cleanText(item, 120)).filter(Boolean))].slice(0, limit)
    : [];
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const jobFields = (body) => ({
  title: cleanText(body.title, 160),
  companyName: cleanText(body.companyName, 160),
  companyLogoUrl: cleanText(body.companyLogoUrl, 1000),
  location: cleanText(body.location, 160),
  workplaceType: body.workplaceType,
  employmentType: body.employmentType,
  seniorityLevel: body.seniorityLevel,
  description: cleanText(body.description, 12000),
  requirements: cleanList(body.requirements),
  skills: cleanList(body.skills),
  salaryMin: body.salaryMin === "" || body.salaryMin == null ? null : Number(body.salaryMin),
  salaryMax: body.salaryMax === "" || body.salaryMax == null ? null : Number(body.salaryMax),
  salaryCurrency: cleanText(body.salaryCurrency, 3).toUpperCase() || "USD",
  applicationMethod: body.applicationMethod,
  externalApplyUrl: cleanText(body.externalApplyUrl, 1000),
  status: body.status,
  expiresAt: body.expiresAt || null,
});

const ensureEmployer = (user) => ["instructor", "admin"].includes(user.user_type);

const enrichJobs = async (jobs, userId) => {
  const ids = jobs.map((job) => job._id);
  if (!ids.length) return [];
  const [saved, applications] = await Promise.all([
    SavedJob.find({ userId, jobId: { $in: ids } }).select("jobId"),
    JobApplication.find({ applicantId: userId, jobId: { $in: ids } }).select("jobId status"),
  ]);
  const savedIds = new Set(saved.map((item) => item.jobId.toString()));
  const applicationByJob = new Map(
    applications.map((item) => [item.jobId.toString(), item.status]),
  );
  return jobs.map((job) => ({
    ...job.toObject(),
    isSaved: savedIds.has(job._id.toString()),
    applicationStatus: applicationByJob.get(job._id.toString()) || null,
  }));
};

export const listJobs = catchAsyncHandler(async (req, res) => {
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 50);
  const filter = { status: "published" };
  if (req.query.search) {
    const pattern = new RegExp(escapeRegex(cleanText(req.query.search, 120)), "i");
    filter.$or = [
      { title: pattern },
      { companyName: pattern },
      { description: pattern },
      { skills: pattern },
    ];
  }
  if (req.query.location) filter.location = new RegExp(escapeRegex(cleanText(req.query.location, 120)), "i");
  if (["on-site", "hybrid", "remote"].includes(req.query.workplaceType)) {
    filter.workplaceType = req.query.workplaceType;
  }
  if (req.query.employmentType) filter.employmentType = req.query.employmentType;

  const [jobs, total] = await Promise.all([
    Job.find(filter)
      .populate("createdBy", "name user_type profile_picture_url")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Job.countDocuments(filter),
  ]);
  return res.status(200).json({
    message: "Jobs fetched successfully.",
    data: await enrichJobs(jobs, req.user._id),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});

export const getJob = catchAsyncHandler(async (req, res) => {
  if (!isObjectId(req.params.jobId)) return res.status(400).json({ message: "Invalid job." });
  const job = await Job.findById(req.params.jobId).populate(
    "createdBy",
    "name user_type profile_picture_url bio",
  );
  if (!job || (job.status !== "published" && job.createdBy._id.toString() !== req.user._id.toString() && req.user.user_type !== "admin")) {
    return res.status(404).json({ message: "Job not found." });
  }
  const [data] = await enrichJobs([job], req.user._id);
  return res.status(200).json({ message: "Job fetched successfully.", data });
});

export const createJob = catchAsyncHandler(async (req, res) => {
  if (!ensureEmployer(req.user)) {
    return res.status(403).json({ message: "Instructor or admin access is required to post jobs." });
  }
  const data = jobFields(req.body);
  if (!data.title || !data.companyName || !data.description) {
    return res.status(400).json({ message: "Title, company, and description are required." });
  }
  if (data.salaryMin != null && data.salaryMax != null && data.salaryMin > data.salaryMax) {
    return res.status(400).json({ message: "Maximum salary must be greater than minimum salary." });
  }
  const job = await Job.create({ ...data, createdBy: req.user._id });
  await job.populate("createdBy", "name user_type profile_picture_url");
  return res.status(201).json({ message: "Job posted successfully.", data: job });
});

export const updateJob = catchAsyncHandler(async (req, res) => {
  if (!isObjectId(req.params.jobId)) return res.status(400).json({ message: "Invalid job." });
  const job = await Job.findById(req.params.jobId);
  if (!job) return res.status(404).json({ message: "Job not found." });
  if (job.createdBy.toString() !== req.user._id.toString() && req.user.user_type !== "admin") {
    return res.status(403).json({ message: "You cannot edit this job." });
  }
  const data = jobFields({ ...job.toObject(), ...req.body });
  Object.assign(job, data);
  await job.save();
  await job.populate("createdBy", "name user_type profile_picture_url");
  return res.status(200).json({ message: "Job updated successfully.", data: job });
});

export const listManagedJobs = catchAsyncHandler(async (req, res) => {
  if (!ensureEmployer(req.user)) return res.status(403).json({ message: "Employer access required." });
  const filter = req.user.user_type === "admin" && req.query.all === "true"
    ? {}
    : { createdBy: req.user._id };
  const jobs = await Job.find(filter)
    .populate("createdBy", "name user_type profile_picture_url")
    .sort({ createdAt: -1 });
  return res.status(200).json({ message: "Managed jobs fetched.", data: jobs });
});

export const toggleSavedJob = catchAsyncHandler(async (req, res) => {
  if (!isObjectId(req.params.jobId) || !(await Job.exists({ _id: req.params.jobId, status: "published" }))) {
    return res.status(404).json({ message: "Job not found." });
  }
  const existing = await SavedJob.findOne({ userId: req.user._id, jobId: req.params.jobId });
  if (existing) {
    await existing.deleteOne();
    return res.status(200).json({ message: "Job removed from saved jobs.", data: { isSaved: false } });
  }
  await SavedJob.create({ userId: req.user._id, jobId: req.params.jobId });
  return res.status(201).json({ message: "Job saved.", data: { isSaved: true } });
});

export const listSavedJobs = catchAsyncHandler(async (req, res) => {
  const records = await SavedJob.find({ userId: req.user._id })
    .sort({ createdAt: -1 })
    .populate({
      path: "jobId",
      populate: { path: "createdBy", select: "name user_type profile_picture_url" },
    });
  const jobs = records.filter((item) => item.jobId).map((item) => item.jobId);
  return res.status(200).json({ message: "Saved jobs fetched.", data: await enrichJobs(jobs, req.user._id) });
});

export const applyToJob = catchAsyncHandler(async (req, res) => {
  if (!isObjectId(req.params.jobId)) return res.status(400).json({ message: "Invalid job." });
  const job = await Job.findOne({ _id: req.params.jobId, status: "published" });
  if (!job) return res.status(404).json({ message: "Job not found or no longer accepting applications." });
  if (job.createdBy.toString() === req.user._id.toString()) {
    return res.status(400).json({ message: "You cannot apply to your own job." });
  }
  if (await JobApplication.exists({ jobId: job._id, applicantId: req.user._id })) {
    return res.status(409).json({ message: "You have already applied to this job." });
  }
  const profile = await ProfessionalProfile.findOne({ userId: req.user._id }).lean();
  const application = await JobApplication.create({
    jobId: job._id,
    applicantId: req.user._id,
    resumeUrl: cleanText(req.body.resumeUrl, 1000),
    coverLetter: cleanText(req.body.coverLetter, 5000),
    contactEmail: cleanText(req.body.contactEmail, 254) || req.user.email,
    contactPhone: cleanText(req.body.contactPhone, 50),
    profileSnapshot: {
      name: req.user.name,
      email: req.user.email,
      userType: req.user.user_type,
      headline: profile?.headline || "",
      location: profile?.location || "",
      skills: profile?.skills || [],
      experience: profile?.experience || [],
      education: profile?.education || [],
    },
    timeline: [{ status: "submitted", changedBy: req.user._id }],
  });
  await Job.findByIdAndUpdate(job._id, { $inc: { applicantsCount: 1 } });
  await Notification.create({
    userId: job.createdBy,
    type: "job",
    message: `${req.user.name} applied for ${job.title}.`,
    link: `/jobs/manage?job=${job._id}`,
  });
  await application.populate("jobId", "title companyName location workplaceType employmentType");
  return res.status(201).json({ message: "Application submitted successfully.", data: application });
});

export const listMyApplications = catchAsyncHandler(async (req, res) => {
  const applications = await JobApplication.find({ applicantId: req.user._id })
    .populate("jobId", "title companyName location workplaceType employmentType status createdBy")
    .sort({ createdAt: -1 });
  return res.status(200).json({ message: "Applications fetched.", data: applications });
});

export const listJobApplications = catchAsyncHandler(async (req, res) => {
  if (!isObjectId(req.params.jobId)) return res.status(400).json({ message: "Invalid job." });
  const job = await Job.findById(req.params.jobId);
  if (!job) return res.status(404).json({ message: "Job not found." });
  if (job.createdBy.toString() !== req.user._id.toString() && req.user.user_type !== "admin") {
    return res.status(403).json({ message: "You cannot review these applications." });
  }
  const applications = await JobApplication.find({ jobId: job._id })
    .populate("applicantId", "name email user_type profile_picture_url bio")
    .sort({ createdAt: -1 });
  return res.status(200).json({ message: "Applicants fetched.", data: applications });
});

export const updateApplicationStatus = catchAsyncHandler(async (req, res) => {
  const statuses = ["reviewing", "shortlisted", "interview", "offer", "rejected"];
  if (!isObjectId(req.params.applicationId) || !statuses.includes(req.body.status)) {
    return res.status(400).json({ message: "Choose a valid application status." });
  }
  const application = await JobApplication.findById(req.params.applicationId).populate("jobId");
  if (!application) return res.status(404).json({ message: "Application not found." });
  if (application.jobId.createdBy.toString() !== req.user._id.toString() && req.user.user_type !== "admin") {
    return res.status(403).json({ message: "You cannot update this application." });
  }
  application.status = req.body.status;
  application.timeline.push({
    status: req.body.status,
    changedBy: req.user._id,
    note: cleanText(req.body.note, 1000),
  });
  await application.save();
  await Notification.create({
    userId: application.applicantId,
    type: "job",
    message: `Your application for ${application.jobId.title} is now ${req.body.status}.`,
    link: "/jobs/applications",
  });
  return res.status(200).json({ message: "Application status updated.", data: application });
});

export const withdrawApplication = catchAsyncHandler(async (req, res) => {
  if (!isObjectId(req.params.applicationId)) return res.status(400).json({ message: "Invalid application." });
  const application = await JobApplication.findOne({
    _id: req.params.applicationId,
    applicantId: req.user._id,
  });
  if (!application) return res.status(404).json({ message: "Application not found." });
  if (["offer", "rejected", "withdrawn"].includes(application.status)) {
    return res.status(400).json({ message: "This application can no longer be withdrawn." });
  }
  application.status = "withdrawn";
  application.timeline.push({ status: "withdrawn", changedBy: req.user._id });
  await application.save();
  return res.status(200).json({ message: "Application withdrawn.", data: application });
});
