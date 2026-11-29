import mongoose from "mongoose";

const socialReactionSchema = new mongoose.Schema(
  {
    postId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SocialPost",
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ["like", "celebrate", "support", "love", "insightful", "curious"],
      default: "like",
    },
  },
  { timestamps: true },
);

socialReactionSchema.index({ postId: 1, userId: 1 }, { unique: true });

export default mongoose.model("SocialReaction", socialReactionSchema);
