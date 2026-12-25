import express from "express";
import {
  loginUser,
  logoutUser,
  registerUser,
  getUserProfile,
  assignUserRole,
  refreshAccessToken,
  getAuthSessions,
  revokeAuthSession,
  logoutAllSessions,
  logoutOtherSessions,
} from "../controllers/auth.controller.js";
import {
  checkAuth,
  authorizeRoles,
} from "../middlewares/auth_middleware.js";
import validateRequest from "../middlewares/validate_request.js";
import {
  validateLoginBody,
  validateRegisterBody,
} from "../validators/auth.validators.js";
import { createRateLimiter } from "../middlewares/security_middleware.js";
import { forgotPassword, resetPassword, changePassword } from "../controllers/password.controller.js";
import { sendVerification, resendVerification, verifyEmail } from "../controllers/verification.controller.js";

const router = express.Router();

const authLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 40 });

router.post("/register", authLimiter, validateRequest(validateRegisterBody), registerUser);
router.post("/login", authLimiter, validateRequest(validateLoginBody), loginUser);
router.post("/refresh", refreshAccessToken);

router.post("/logout", logoutUser);
router.get("/sessions", checkAuth, getAuthSessions);
router.delete("/sessions/:sessionId", checkAuth, revokeAuthSession);
router.post("/logout-all", checkAuth, logoutAllSessions);
router.post("/logout-others", checkAuth, logoutOtherSessions);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);
router.post("/change-password", checkAuth, changePassword);
router.post("/send-verification", sendVerification);
router.post("/resend-verification", resendVerification);
router.post("/verify-email", verifyEmail);

router.get("/profile", checkAuth, getUserProfile);

// Admin Route to Assing Roles
router.put(
  "/admin/assign-role",
  checkAuth,
  authorizeRoles("admin"),
  assignUserRole,
);

export default router;
