import mongoose from "mongoose";

const authAuditLogSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
    actor_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    event_type: { type: String, required: true, index: true, maxlength: 100 },
    outcome: { type: String, enum: ["success", "failure"], required: true, index: true },
    request_id: { type: String, default: null, maxlength: 100 },
    ip_hash: { type: String, default: null, maxlength: 64 },
    user_agent: { type: String, default: null, maxlength: 500 },
  },
  { timestamps: true },
);

authAuditLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 90 });

export default mongoose.model("AuthAuditLog", authAuditLogSchema);
