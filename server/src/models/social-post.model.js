import mongoose from "mongoose";

const mediaSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true, maxlength: 1000 },
    type: { type: String, enum: ["image", "video", "document", "link"], required: true },
    alt: { type: String, trim: true, maxlength: 300, default: "" },
  },
  { _id: false },
);

const socialPostSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    content: { type: String, trim: true, maxlength: 3000, default: "" },
    media: {
      type: [mediaSchema],
      default: [],
      validate: [(items) => items.length <= 4, "A post supports up to four media items."],
    },
    visibility: {
      type: String,
      enum: ["public", "connections", "private"],
      default: "public",
      index: true,
    },
    kind: {
      type: String,
      enum: ["post", "article", "course", "certificate", "job"],
      default: "post",
    },
    courseRef: { type: mongoose.Schema.Types.ObjectId, ref: "Course", default: null },
    sharedPost: { type: mongoose.Schema.Types.ObjectId, ref: "SocialPost", default: null },
    editedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

socialPostSchema.index({ createdAt: -1 });
socialPostSchema.index({ author: 1, createdAt: -1 });

export default mongoose.model("SocialPost", socialPostSchema);
