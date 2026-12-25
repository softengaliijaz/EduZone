import crypto from "crypto";
import { findActiveSessionById } from "../services/session.service.js";
import { verifyAccessToken } from "../utils/token.js";
import { extractToken } from "./auth_middleware.js";

const safeMethods = new Set(["GET", "HEAD", "OPTIONS"]);
const exemptPaths = new Set([
  "/api/auth/login",
  "/api/auth/register",
  "/api/auth/refresh",
  "/api/auth/forgot-password",
  "/api/auth/reset-password",
  "/api/auth/send-verification",
  "/api/auth/resend-verification",
  "/api/auth/verify-email",
]);

export const generateCsrfToken = () => crypto.randomBytes(32).toString("base64url");

export const csrfProtection = async (req, res, next) => {
  if (safeMethods.has(req.method) || exemptPaths.has(req.path)) return next();

  const hasAuthenticationCookie =
    Boolean(req.cookies?.access_token) ||
    Boolean(req.cookies?.refresh_token) ||
    Boolean(req.cookies?.token) ||
    Boolean(req.headers.authorization?.startsWith("Bearer "));
  if (!hasAuthenticationCookie) return next();

  const cookieToken = req.cookies?.csrf_token;
  const headerToken = req.get("x-csrf-token");
  if (!cookieToken || !headerToken || cookieToken !== headerToken) {
    return res.status(403).json({
      success: false,
      message: "CSRF validation failed.",
      code: "CSRF_INVALID",
    });
  }

  const token = extractToken(req);
  if (token) {
    try {
      const decoded = verifyAccessToken(token);
      if (decoded.sid) {
        const session = await findActiveSessionById(decoded.sid);
        if (
          !session ||
          session.csrf_token_hash !== crypto.createHash("sha256").update(cookieToken).digest("hex")
        ) {
          return res.status(403).json({
            success: false,
            message: "CSRF validation failed.",
            code: "CSRF_INVALID",
          });
        }
      }
    } catch {
      return next();
    }
  }

  return next();
};
