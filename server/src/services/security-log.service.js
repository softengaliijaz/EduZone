import crypto from "crypto";
import AuthAuditLog from "../models/auth-audit-log.model.js";

export const recordAuthEvent = async ({
  userId = null,
  actorId = null,
  eventType,
  outcome,
  req = null,
}) => {
  try {
    const ip = String(req?.ip || req?.headers?.["x-forwarded-for"] || "");
    await AuthAuditLog.create({
      user_id: userId,
      actor_id: actorId,
      event_type: eventType,
      outcome,
      request_id: req?.headers?.["x-request-id"]?.slice(0, 100) || null,
      ip_hash: ip ? crypto.createHash("sha256").update(ip).digest("hex") : null,
      user_agent: req?.headers?.["user-agent"]?.slice(0, 500) || null,
    });
  } catch {
    // Authentication remains available if audit persistence fails.
  }
};
