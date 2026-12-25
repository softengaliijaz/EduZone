import { signAccessToken } from "./token.js";
import {
  hashPassword,
  verifyPassword,
  identifyPasswordFormat,
  needsPasswordRehash,
} from "../services/password.service.js";

export const hashAuthPassword = async (password) => {
  return hashPassword(password);
};

export const compareAndSecurePassword = async (password, hashedPassword) => {
  return verifyPassword(password, hashedPassword);
};

export const getPasswordHashFormat = identifyPasswordFormat;
export const passwordNeedsRehash = needsPasswordRehash;

export const generateToken = (user) => {
  return signAccessToken(user);
};

export const formatUserResponse = (user) => {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    user_type: user.user_type,
    profile_picture_url: user.profile_picture_url,
    bio: user.bio,
    email_verified_at: user.email_verified_at || null,
    password_changed_at: user.password_changed_at || null,
    last_login_at: user.last_login_at || null,
    account_status: user.account_status || "active",
    mfa_enabled: Boolean(user.mfa_enabled),
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
};
