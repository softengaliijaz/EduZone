import crypto from "crypto";
import AuthSession from "../models/session.model.js";
import { hashToken } from "../utils/token.js";

export const generateRandomIdentifier = () =>
  crypto.randomBytes(32).toString("base64url");

export const createSession = async ({
  user,
  refreshToken,
  csrfToken,
  req,
  sessionId,
  idleMinutes = 10080,
  absoluteDays = 30,
}) => {
  const now = new Date();
  const idleMs = idleMinutes * 60 * 1000;
  const absoluteMs = absoluteDays * 24 * 60 * 60 * 1000;
  const userAgent = String(req?.headers?.["user-agent"] || "");
  const resolvedSessionId = sessionId || generateRandomIdentifier();
  const familyId = generateRandomIdentifier();

  return AuthSession.create({
    user_id: user._id,
    session_id: resolvedSessionId,
    refresh_token_hash: hashToken(refreshToken),
    csrf_token_hash: hashToken(csrfToken),
    token_family_id: familyId,
    device_name: "EduZone browser",
    browser: userAgent.includes("Chrome") ? "Chrome" : userAgent.includes("Firefox") ? "Firefox" : "Browser",
    operating_system: userAgent.includes("Windows") ? "Windows" : userAgent.includes("Android") ? "Android" : userAgent.includes("iPhone") ? "iOS" : "Unknown",
    created_at: now,
    last_used_at: now,
    expires_at: new Date(now.getTime() + idleMs),
    absolute_expires_at: new Date(now.getTime() + absoluteMs),
  });
};

export const findActiveSessionById = (sessionId) =>
  AuthSession.findOne({
    session_id: sessionId,
    revoked_at: null,
    expires_at: { $gt: new Date() },
    absolute_expires_at: { $gt: new Date() },
  }).select("+refresh_token_hash +csrf_token_hash");

export const revokeSession = async (sessionId, reason = "logout") =>
  AuthSession.updateOne(
    { session_id: sessionId, revoked_at: null },
    { $set: { revoked_at: new Date(), revocation_reason: reason } },
  );

export const revokeAllUserSessions = async (userId, reason = "logout_all") =>
  AuthSession.updateMany(
    { user_id: userId, revoked_at: null },
    { $set: { revoked_at: new Date(), revocation_reason: reason } },
  );

export const revokeOtherUserSessions = async (userId, currentSessionId) =>
  AuthSession.updateMany(
    { user_id: userId, session_id: { $ne: currentSessionId }, revoked_at: null },
    { $set: { revoked_at: new Date(), revocation_reason: "logout_others" } },
  );
