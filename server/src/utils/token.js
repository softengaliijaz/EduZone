import crypto from "crypto";
import jwt from "jsonwebtoken";
import env from "../config/env.js";

const assertSecrets = () => {
  if (!env.accessTokenSecret || !env.refreshTokenSecret) {
    throw new Error(
      "Token secret missing. Set ACCESS_TOKEN_SECRET and REFRESH_TOKEN_SECRET.",
    );
  }
  if (env.nodeEnv === "production" && !env.hasDistinctTokenSecrets) {
    throw new Error(
      "Production requires distinct ACCESS_TOKEN_SECRET and REFRESH_TOKEN_SECRET values.",
    );
  }
};

export const buildTokenPayload = (user) => ({
  sub: user._id.toString(),
  userId: user._id.toString(),
  user_type: user.user_type,
  jti: crypto.randomUUID(),
  sid: user.currentSessionId || null,
  sv: user.session_version || 1,
});

export const signAccessToken = (user) => {
  assertSecrets();
  return jwt.sign(buildTokenPayload(user), env.accessTokenSecret, {
    algorithm: "HS256",
    expiresIn: env.accessTokenExpiresIn,
    issuer: process.env.JWT_ISSUER || "eduzone",
    audience: process.env.JWT_AUDIENCE || "eduzone-web",
    subject: user._id.toString(),
    jwtid: crypto.randomUUID(),
  });
};

export const signRefreshToken = (user) => {
  assertSecrets();
  return jwt.sign(buildTokenPayload(user), env.refreshTokenSecret, {
    algorithm: "HS256",
    expiresIn: env.refreshTokenExpiresIn,
    issuer: process.env.JWT_ISSUER || "eduzone",
    audience: process.env.JWT_AUDIENCE || "eduzone-web",
    subject: user._id.toString(),
    jwtid: crypto.randomUUID(),
  });
};

export const verifyAccessToken = (token) => {
  try {
    return jwt.verify(token, env.accessTokenSecret, {
      algorithms: ["HS256"],
      issuer: process.env.JWT_ISSUER || "eduzone",
      audience: process.env.JWT_AUDIENCE || "eduzone-web",
    });
  } catch (error) {
    if (error.name === "TokenExpiredError") throw error;
    return jwt.verify(token, env.accessTokenSecret, { algorithms: ["HS256"] });
  }
};

export const verifyRefreshToken = (token) => {
  try {
    return jwt.verify(token, env.refreshTokenSecret, {
      algorithms: ["HS256"],
      issuer: process.env.JWT_ISSUER || "eduzone",
      audience: process.env.JWT_AUDIENCE || "eduzone-web",
    });
  } catch (error) {
    if (error.name === "TokenExpiredError") throw error;
    return jwt.verify(token, env.refreshTokenSecret, { algorithms: ["HS256"] });
  }
};

export const hashToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

export const accessCookieOptions = {
  httpOnly: true,
  secure: env.authCookieSecure,
  sameSite: env.authCookieSameSite,
  domain: env.authCookieDomain,
  maxAge: 15 * 60 * 1000,
};

export const refreshCookieOptions = {
  httpOnly: true,
  secure: env.authCookieSecure,
  sameSite: env.authCookieSameSite,
  domain: env.authCookieDomain,
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: "/api/auth",
};

export const csrfCookieOptions = {
  httpOnly: false,
  secure: env.authCookieSecure,
  sameSite: env.authCookieSameSite,
  domain: env.authCookieDomain,
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: "/",
};
