import crypto from "crypto";
import User from "../models/auth.model.js";
import EmailVerification from "../models/email-verification.model.js";
import { catchAsyncHandler } from "../middlewares/error_middleware.js";
import { sendError, sendSuccess } from "../utils/api_response.js";
import { hashToken } from "../utils/token.js";
import { sendEmail } from "../utils/node_mailer.js";
import { recordAuthEvent } from "../services/security-log.service.js";

export const issueVerification = async (user, req) => {
  await EmailVerification.updateMany(
    { user_id: user._id, used_at: null },
    { $set: { used_at: new Date() } },
  );
  const token = crypto.randomBytes(32).toString("base64url");
  await EmailVerification.create({
    user_id: user._id,
    token_hash: hashToken(token),
    expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000),
  });
  await sendEmail(user.email, "Verify your EduZone email", "email_verification", {
    name: user.name,
    verificationToken: token,
  }).catch(() => {});
};

export const sendVerification = catchAsyncHandler(async (req, res) => {
  const user = req.user
    ? await User.findById(req.user._id)
    : await User.findOne({ email: String(req.body?.email || "").trim().toLowerCase() });
  if (!user) return sendSuccess(res, { message: "If the account exists, a verification email will be sent." });
  if (user.email_verified_at) {
    return sendSuccess(res, { message: "This email address is already verified." });
  }
  await issueVerification(user, req);
  await recordAuthEvent({ userId: user._id, eventType: "email_verification_sent", outcome: "success", req });
  return sendSuccess(res, { message: "If the account exists, a verification email will be sent." });
});

export const resendVerification = sendVerification;

export const verifyEmail = catchAsyncHandler(async (req, res) => {
  const token = String(req.body?.token || "");
  if (!token) return sendError(res, { statusCode: 400, message: "Verification token is required." });

  const verification = await EmailVerification.findOne({
    token_hash: hashToken(token),
    used_at: null,
    expires_at: { $gt: new Date() },
  }).select("+token_hash");
  if (!verification) return sendError(res, { statusCode: 400, message: "Verification link is invalid or expired." });

  const claimed = await EmailVerification.findOneAndUpdate(
    { _id: verification._id, used_at: null, expires_at: { $gt: new Date() } },
    { $set: { used_at: new Date() } },
    { new: true },
  );
  if (!claimed) return sendError(res, { statusCode: 400, message: "Verification link has already been used." });

  await User.findByIdAndUpdate(verification.user_id, { $set: { email_verified_at: new Date() } });
  await recordAuthEvent({ userId: verification.user_id, eventType: "email_verified", outcome: "success", req });
  return sendSuccess(res, { message: "Email address verified successfully." });
});
