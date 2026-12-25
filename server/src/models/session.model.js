import mongoose from "mongoose";

const sessionSchema = new mongoose.Schema(
  {
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    session_id: {
      type: String,
      required: true,
      unique: true,
    },
    refresh_token_hash: {
      type: String,
      required: true,
      select: false,
    },
    csrf_token_hash: {
      type: String,
      required: true,
      select: false,
    },
    token_family_id: {
      type: String,
      required: true,
      index: true,
    },
    device_name: { type: String, default: "Unknown device", maxlength: 100 },
    browser: { type: String, default: "Unknown browser", maxlength: 100 },
    operating_system: { type: String, default: "Unknown system", maxlength: 100 },
    created_at: { type: Date, default: Date.now },
    last_used_at: { type: Date, default: Date.now },
    expires_at: { type: Date, required: true, index: true },
    absolute_expires_at: { type: Date, required: true, index: true },
    revoked_at: { type: Date, default: null },
    revocation_reason: { type: String, default: null, maxlength: 100 },
  },
  { timestamps: false },
);

sessionSchema.index({ expires_at: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model("AuthSession", sessionSchema);
