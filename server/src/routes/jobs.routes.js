import express from "express";
import { checkAuth } from "../middlewares/auth_middleware.js";
import {
  applyToJob,
  createJob,
  getJob,
  listJobApplications,
  listJobs,
  listManagedJobs,
  listMyApplications,
  listSavedJobs,
  toggleSavedJob,
  updateApplicationStatus,
  updateJob,
  withdrawApplication,
} from "../controllers/jobs.controller.js";

const router = express.Router();
router.use(checkAuth);

router.get("/", listJobs);
router.get("/saved", listSavedJobs);
router.get("/applications/me", listMyApplications);
router.get("/managed", listManagedJobs);
router.post("/", createJob);
router.patch("/applications/:applicationId/status", updateApplicationStatus);
router.patch("/applications/:applicationId/withdraw", withdrawApplication);
router.get("/:jobId", getJob);
router.patch("/:jobId", updateJob);
router.post("/:jobId/save", toggleSavedJob);
router.post("/:jobId/applications", applyToJob);
router.get("/:jobId/applications", listJobApplications);

export default router;
