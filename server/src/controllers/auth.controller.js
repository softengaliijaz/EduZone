import { catchAsyncHandler } from "../middlewares/error_middleware.js";
import User from "../models/auth.model.js";
import {
  compareAndSecurePassword,
  hashAuthPassword,
  formatUserResponse,
} from "../utils/helpers.js";
import { sendEmail } from "../utils/node_mailer.js";
import Notification from "../models/notifications.model.js";
import {
  accessCookieOptions,
  hashToken,
  refreshCookieOptions,
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
} from "../utils/token.js";
import {
  validateLoginBody,
  validateRegisterBody,
} from "../validators/auth.validators.js";
import { sendError, sendSuccess } from "../utils/api_response.js";
import {
  hashPassword,
  validatePasswordPolicy,
  identifyPasswordFormat,
  needsPasswordRehash,
  verifyPassword,
} from "../services/password.service.js";
import {
  createSession,
  findActiveSessionById,
  revokeSession,
  revokeAllUserSessions,
  revokeOtherUserSessions,
} from "../services/session.service.js";
import AuthSession from "../models/session.model.js";
import { generateCsrfToken } from "../middlewares/csrf_middleware.js";
import { generateRandomIdentifier } from "../services/session.service.js";
import { csrfCookieOptions } from "../utils/token.js";
import { recordAuthEvent } from "../services/security-log.service.js";
import { issueVerification } from "./verification.controller.js";

const setAuthCookies = (res, accessToken, refreshToken, csrfToken) => {
  res.cookie("access_token", accessToken, accessCookieOptions);
  res.cookie("refresh_token", refreshToken, refreshCookieOptions);
  if (csrfToken) res.cookie("csrf_token", csrfToken, csrfCookieOptions);
  // Backward compatibility with existing frontend/local usage.
  res.cookie("token", accessToken, accessCookieOptions);
};

const clearAuthCookies = (res) => {
  const cleanupOptions = {
    httpOnly: true,
    secure: accessCookieOptions.secure,
    sameSite: accessCookieOptions.sameSite,
    domain: accessCookieOptions.domain,
  };

  res.clearCookie("access_token", { ...cleanupOptions, path: "/" });
  res.clearCookie("refresh_token", { ...cleanupOptions, path: "/api/auth" });
  res.clearCookie("csrf_token", { ...cleanupOptions, httpOnly: false, path: "/" });
  res.clearCookie("token", { ...cleanupOptions, path: "/" });
};

export const registerUser = catchAsyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  const validationErrors = validateRegisterBody(req.body || {});

  if (validationErrors.length) {
    return sendError(res, {
      statusCode: 400,
      message: "Validation failed.",
      errors: validationErrors,
    });
  }
  const passwordError = validatePasswordPolicy(password);
  if (passwordError) {
    return sendError(res, { statusCode: 400, message: passwordError });
  }

  const existingUser = await User.findOne({
    email: email.toLowerCase().trim(),
  });
  if (existingUser) {
    return sendError(res, {
      statusCode: 409,
      message: "A user with this email already exists.",
    });
  }

  const hashedPassword = await hashPassword(password);
  const newUser = await User.create({
    name: name.trim(),
    email: email.toLowerCase().trim(),
    password: hashedPassword,
    password_changed_at: new Date(),
    account_status: "active",
  });

  const csrfToken = generateCsrfToken();
  newUser.currentSessionId = generateRandomIdentifier();
  const refreshToken = signRefreshToken(newUser);
  const session = await createSession({
    user: newUser,
    refreshToken,
    csrfToken,
    req,
    sessionId: newUser.currentSessionId,
  });
  newUser.currentSessionId = session.session_id;
  newUser.refresh_token_hash = hashToken(refreshToken);
  newUser.last_login_at = new Date();
  await newUser.save();
  const accessToken = signAccessToken(newUser);

  const userData = formatUserResponse(newUser);

  setAuthCookies(res, accessToken, refreshToken, csrfToken);

  sendEmail(newUser.email, "Welcome to EduZone", "send_mail", userData).catch(
    (emailError) => {
      console.error("Welcome email failed:", emailError.message);
    },
  );
  issueVerification(newUser, req).catch(() => {});

  Notification.create({
    userId: newUser._id,
    message: `Welcome ${newUser.name}! Your account has been created.`,
    type: "info",
    link: "/user/learning-room",
  }).catch((notificationError) => {
    console.error("Notification creation failed:", notificationError.message);
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: "User registered successfully.",
    data: {
      user: userData,
    },
  });
});

export const loginUser = catchAsyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const validationErrors = validateLoginBody(req.body || {});

  if (validationErrors.length) {
    clearAuthCookies(res);
    return sendError(res, {
      statusCode: 400,
      message: "Validation failed.",
      errors: validationErrors,
    });
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select(
    "+password +refresh_token_hash",
  );

  if (!user) {
    clearAuthCookies(res);
    return sendError(res, {
      statusCode: 400,
      message: "Invalid email or password.",
    });
  }

  const isValid = await compareAndSecurePassword(password, user.password);
  if (!isValid) {
    clearAuthCookies(res);
    return sendError(res, {
      statusCode: 400,
      message: "Invalid email or password.",
    });
  }
  if (["suspended", "disabled"].includes(user.account_status)) {
    clearAuthCookies(res);
    return sendError(res, {
      statusCode: 403,
      message: "This account is currently restricted.",
    });
  }

  if (identifyPasswordFormat(user.password) === "bcrypt" || await needsPasswordRehash(user.password)) {
    const replacement = await hashPassword(password);
    await User.findOneAndUpdate(
      { _id: user._id, password: user.password },
      { $set: { password: replacement, password_changed_at: new Date() } },
    );
    user.password = replacement;
  }

  const csrfToken = generateCsrfToken();
  user.currentSessionId = generateRandomIdentifier();
  const refreshToken = signRefreshToken(user);
  const session = await createSession({
    user,
    refreshToken,
    csrfToken,
    req,
    sessionId: user.currentSessionId,
  });
  user.refresh_token_hash = hashToken(refreshToken);
  user.last_login_at = new Date();
  await user.save();
  const accessToken = signAccessToken(user);

  const userData = formatUserResponse(user);

  setAuthCookies(res, accessToken, refreshToken, csrfToken);

  return sendSuccess(res, {
    message: "User logged in successfully.",
    data: {
      user: userData,
    },
  });
});

export const refreshAccessToken = catchAsyncHandler(async (req, res) => {
  const refreshToken = req.cookies?.refresh_token || req.body?.refreshToken;

  if (!refreshToken) {
    clearAuthCookies(res);
    return sendError(res, {
      statusCode: 401,
      message: "Refresh token is required.",
    });
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch (_error) {
    clearAuthCookies(res);
    return sendError(res, {
      statusCode: 401,
      message: "Invalid or expired refresh token.",
    });
  }

  const user = await User.findById(decoded.userId).select(
    "-password +refresh_token_hash",
  );
  if (!user || ["suspended", "disabled"].includes(user.account_status)) {
    clearAuthCookies(res);
    return sendError(res, {
      statusCode: 401,
      message: "Refresh session is invalid.",
    });
  }

  if (decoded.sid) {
    const session = await findActiveSessionById(decoded.sid);
    if (
      !session ||
      session.user_id.toString() !== user._id.toString() ||
      session.refresh_token_hash !== hashToken(refreshToken)
    ) {
      clearAuthCookies(res);
      return sendError(res, {
        statusCode: 401,
        message: "Refresh session is invalid or revoked.",
      });
    }

    const csrfToken = generateCsrfToken();
    user.currentSessionId = session.session_id;
    const newRefreshToken = signRefreshToken(user);
    const now = new Date();
    await AuthSession.updateOne(
      { _id: session._id, revoked_at: null, refresh_token_hash: hashToken(refreshToken) },
      {
        $set: {
          refresh_token_hash: hashToken(newRefreshToken),
          csrf_token_hash: hashToken(csrfToken),
          last_used_at: now,
          expires_at: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
        },
      },
    );
    const newAccessToken = signAccessToken(user);
    setAuthCookies(res, newAccessToken, newRefreshToken, csrfToken);
    return sendSuccess(res, {
      message: "Token refreshed successfully.",
      data: {
        user: formatUserResponse(user),
      },
    });
  }

  // Legacy session fallback: migrate to a dedicated session without changing user identity.
  if (!user.refresh_token_hash || user.refresh_token_hash !== hashToken(refreshToken)) {
    clearAuthCookies(res);
    return sendError(res, { statusCode: 401, message: "Refresh session is invalid." });
  }
  const csrfToken = generateCsrfToken();
  user.currentSessionId = generateRandomIdentifier();
  const newRefreshToken = signRefreshToken(user);
  await createSession({ user, refreshToken: newRefreshToken, csrfToken, req, sessionId: user.currentSessionId });
  user.refresh_token_hash = null;
  await user.save();
  const newAccessToken = signAccessToken(user);
  setAuthCookies(res, newAccessToken, newRefreshToken, csrfToken);

  return sendSuccess(res, {
    message: "Token refreshed successfully.",
    data: {
      user: formatUserResponse(user),
    },
  });
});

export const logoutUser = catchAsyncHandler(async (req, res) => {
  const accessToken =
    req.cookies?.access_token ||
    req.cookies?.token ||
    req.headers.authorization?.replace(/^Bearer\s+/i, "");
  const refreshToken = req.cookies?.refresh_token;
  let sessionId = null;
  let userId = req.user?._id || null;
  try {
    if (accessToken) {
      const decoded = verifyAccessToken(accessToken);
      sessionId = decoded.sid || null;
      userId = decoded.userId || decoded.sub || userId;
    } else if (refreshToken) {
      const decoded = verifyRefreshToken(refreshToken);
      sessionId = decoded.sid || null;
      userId = decoded.userId || decoded.sub || userId;
    }
  } catch {
    // Logout remains idempotent for expired or malformed credentials.
  }
  if (sessionId) await revokeSession(sessionId, "logout");
  if (userId) await User.findByIdAndUpdate(userId, { refresh_token_hash: null });

  clearAuthCookies(res);

  return sendSuccess(res, {
    message: "User logged out successfully.",
  });
});

export const getUserProfile = catchAsyncHandler(async (req, res) => {
  const userId = req.user?._id;

  if (!userId) {
    return sendError(res, {
      statusCode: 401,
      message: "Unauthorized access.",
    });
  }

  const user = await User.findById(userId).select("-password");
  if (!user) {
    return sendError(res, {
      statusCode: 404,
      message: "User not found.",
    });
  }

  return sendSuccess(res, {
    message: "User profile fetched successfully.",
    data: formatUserResponse(user),
  });
});

export const getAuthSessions = catchAsyncHandler(async (req, res) => {
  const accessToken =
    req.cookies?.access_token ||
    req.cookies?.token ||
    req.headers.authorization?.replace(/^Bearer\s+/i, "");
  let currentSessionId = null;
  if (accessToken) {
    try {
      currentSessionId = verifyAccessToken(accessToken).sid || null;
    } catch {}
  }

  const sessions = await AuthSession.find({
    user_id: req.user._id,
    revoked_at: null,
    expires_at: { $gt: new Date() },
    absolute_expires_at: { $gt: new Date() },
  }).sort({ last_used_at: -1 }).select("-refresh_token_hash -csrf_token_hash");

  return sendSuccess(res, {
    data: {
      sessions: sessions.map((session) => ({
        sessionId: session.session_id,
        deviceName: session.device_name,
        browser: session.browser,
        operatingSystem: session.operating_system,
        createdAt: session.created_at,
        lastUsedAt: session.last_used_at,
        isCurrent: session.session_id === currentSessionId,
      })),
    },
  });
});

export const revokeAuthSession = catchAsyncHandler(async (req, res) => {
  const session = await AuthSession.findOne({
    session_id: req.params.sessionId,
    user_id: req.user._id,
  });
  if (!session) return sendError(res, { statusCode: 404, message: "Session not found." });
  await revokeSession(session.session_id, "revoked_by_user");
  return sendSuccess(res, { message: "Session revoked successfully." });
});

export const logoutAllSessions = catchAsyncHandler(async (req, res) => {
  await revokeAllUserSessions(req.user._id, "logout_all");
  await User.findByIdAndUpdate(req.user._id, {
    refresh_token_hash: null,
    $inc: { session_version: 1 },
  });
  clearAuthCookies(res);
  const io = req.app?.get("io");
  if (io) {
    for (const socket of io.sockets.sockets.values()) {
      if (socket.user?._id?.toString() === req.user._id.toString()) socket.disconnect(true);
    }
  }
  return sendSuccess(res, { message: "Signed out from all sessions." });
});

export const logoutOtherSessions = catchAsyncHandler(async (req, res) => {
  const accessToken =
    req.cookies?.access_token ||
    req.cookies?.token ||
    req.headers.authorization?.replace(/^Bearer\s+/i, "");
  let currentSessionId = null;
  if (accessToken) {
    try {
      currentSessionId = verifyAccessToken(accessToken).sid || null;
    } catch {}
  }
  await revokeOtherUserSessions(req.user._id, currentSessionId);
  return sendSuccess(res, { message: "Signed out from other sessions." });
});

// Assign Role
export const assignUserRole = catchAsyncHandler(async (req, res) => {
  const { userId, newRole } = req.body;

  if (!userId || !newRole) {
    return res
      .status(400)
      .json({ message: "User ID and new role are required." });
  }

  const validRoles = ["student", "admin", "instructor"];
  if (!validRoles.includes(newRole)) {
    return res.status(400).json({ message: `Invalid role: '${newRole}'` });
  }

  const user = await User.findById(userId);
  if (!user) {
    return res.status(404).json({ message: "User not found." });
  }

  user.user_type = newRole;
  user.session_version = (user.session_version || 1) + 1;
  await user.save();

  return res.status(200).json({
    message: `Role updated successfully to '${newRole}'`,
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      user_type: user.user_type,
    },
  });
});
