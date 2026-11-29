import mongoose from "mongoose";

const connectionSchema = new mongoose.Schema(
  {
    connectionKey: { type: String, required: true, unique: true, index: true },
    requester: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["pending", "accepted", "declined", "blocked"],
      default: "pending",
      index: true,
    },
    actionedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    respondedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

connectionSchema.index({ requester: 1, status: 1, createdAt: -1 });
connectionSchema.index({ recipient: 1, status: 1, createdAt: -1 });

export default mongoose.model("Connection", connectionSchema);
