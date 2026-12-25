import crypto from "crypto";
import User from "../models/auth.model.js";
import PasswordReset from "../models/password-reset.model.js";
import { catchAsyncHandler } from "../middlewares/error_middleware.js";
import { sendError, sendSuccess } from "../utils/api_response.js";
import { hashPassword, validatePasswordPolicy, verifyPassword } from "../services/password.service.js";
import { hashToken, accessCookieOptions, refreshCookieOptions, csrfCookieOptions } from "../utils/token.js";
import { revokeAllUserSessions } from "../services/session.service.js";
import { recordAuthEvent } from "../services/security-log.service.js";
import { sendEmail } from "../utils/node_mailer.js";

const clearAuthCookies = (res) => {
  for (const name of ["access_token", "refresh_token", "token"]) {
    res.clearCookie(name, {
      httpOnly: true,
      secure: accessCookieOptions.secure,
      sameSite: accessCookieOptions.sameSite,
      path: name === "refresh_token" ? "/api/auth" : "/",
      domain: accessCookieOptions.domain,
    });
  }
  res.clearCookie("csrf_token", { ...csrfCookieOptions, httpOnly: false });
};

export const forgotPassword = catchAsyncHandler(async (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase();
  const genericMessage = "If an account exists for that email, password reset instructions will be sent.";
  if (!email) return sendSuccess(res, { message: genericMessage });

  const user = await User.findOne({ email });
  if (user) {
    await PasswordReset.updateMany({ user_id: user._id, used_at: null }, { $set: { used_at: new Date() } });
    const token = crypto.randomBytes(32).toString("base64url");
    await PasswordReset.create({
      user_id: user._id,
      token_hash: hashToken(token),
      expires_at: new Date(Date.now() + 15 * 60 * 1000),
    });
    sendEmail(user.email, "Reset your EduZone password", "password_reset", {
      name: user.name,
      resetToken: token,
    }).catch(() => {});
  }
  return sendSuccess(res, { message: genericMessage });
});

export const resetPassword = catchAsyncHandler(async (req, res) => {
  const token = String(req.body?.token || "");
  const password = req.body?.password;
  const passwordError = validatePasswordPolicy(password);
  if (!token) return sendError(res, { statusCode: 400, message: "Reset token is required." });
  if (passwordError) return sendError(res, { statusCode: 400, message: passwordError });

  const reset = await PasswordReset.findOne({
    token_hash: hashToken(token),
    used_at: null,
    expires_at: { $gt: new Date() },
  }).select("+token_hash");
  if (!reset) return sendError(res, { statusCode: 400, message: "Reset link is invalid or expired." });

  const claimed = await PasswordReset.findOneAndUpdate(
    { _id: reset._id, used_at: null, expires_at: { $gt: new Date() } },
    { $set: { used_at: new Date() } },
    { new: true },
  );
  if (!claimed) return sendError(res, { statusCode: 400, message: "Reset link has already been used." });

  const replacement = await hashPassword(password);
  const resetUser = await User.findById(reset.user_id).select("session_version");
  await User.findByIdAndUpdate(reset.user_id, {
    $set: {
      password: replacement,
      password_changed_at: new Date(),
      refresh_token_hash: null,
      session_version: (resetUser?.session_version || 1) + 1,
    },
  });
  await revokeAllUserSessions(reset.user_id, "password_reset");
  await recordAuthEvent({ userId: reset.user_id, eventType: "password_reset_completed", outcome: "success", req });
  clearAuthCookies(res);
  const io = req.app?.get("io");
  if (io) {
    for (const socket of io.sockets.sockets.values()) {
      if (socket.user?._id?.toString() === reset.user_id.toString()) socket.disconnect(true);
    }
  }
  return sendSuccess(res, { message: "Password reset successfully. Sign in with your new password." });
});

export const changePassword = catchAsyncHandler(async (req, res) => {
  const currentPassword = req.body?.currentPassword;
  const newPassword = req.body?.newPassword;
  const policyError = validatePasswordPolicy(newPassword);
  if (!currentPassword) return sendError(res, { statusCode: 400, message: "Current password is required." });
  if (policyError) return sendError(res, { statusCode: 400, message: policyError });

  const user = await User.findById(req.user._id).select("+password");
  if (!user || !(await verifyPassword(currentPassword, user.password))) {
    return sendError(res, { statusCode: 400, message: "Current password is incorrect." });
  }
  const replacement = await hashPassword(newPassword);
  await User.findByIdAndUpdate(user._id, {
    $set: {
      password: replacement,
      password_changed_at: new Date(),
      refresh_token_hash: null,
    },
    $inc: { session_version: 1 },
  });
  await revokeAllUserSessions(user._id, "password_change");
  await recordAuthEvent({ userId: user._id, eventType: "password_changed", outcome: "success", req });
  clearAuthCookies(res);
  return sendSuccess(res, { message: "Password changed successfully. Sign in again." });
});
