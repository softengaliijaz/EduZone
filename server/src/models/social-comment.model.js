import mongoose from "mongoose";

const socialCommentSchema = new mongoose.Schema(
  {
    postId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SocialPost",
      required: true,
      index: true,
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    content: { type: String, required: true, trim: true, maxlength: 1250 },
    parentComment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SocialComment",
      default: null,
    },
    editedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

socialCommentSchema.index({ postId: 1, createdAt: 1 });

export default mongoose.model("SocialComment", socialCommentSchema);
