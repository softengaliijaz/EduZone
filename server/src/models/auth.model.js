import mongoose from "mongoose";
import getRandomBio from "../utils/constants.js";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },

    password: {
      type: String,
      required: true,
      select: false,
    },

    refresh_token_hash: {
      type: String,
      default: null,
      select: false,
    },
    email_verified_at: {
      type: Date,
      default: null,
    },
    password_changed_at: {
      type: Date,
      default: null,
    },
    last_login_at: {
      type: Date,
      default: null,
    },
    account_status: {
      type: String,
      enum: ["pending", "active", "suspended", "disabled"],
      default: "active",
    },
    mfa_enabled: {
      type: Boolean,
      default: false,
    },
    session_version: {
      type: Number,
      default: 1,
      min: 1,
    },

    user_type: {
      type: String,
      enum: ["student", "instructor", "admin"],
      default: "student",
      required: true,
    },

    profile_picture_url: {
      type: String,
      default: null,
      trim: true,
    },

    bio: {
      type: String,
      default: getRandomBio,
      maxlength: 300,
      trim: true,
    },
  },
  {
    timestamps: true,
  },
);

export default mongoose.model("User", userSchema);
