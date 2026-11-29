import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema(
  {
    courseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: true,
    },
    title: { type: String, required: true, trim: true },
    instructorName: { type: String, default: "EduZone Instructor" },
    image: { type: String, default: null },
    price: { type: Number, min: 0, required: true },
    currency: { type: String, default: "USD", uppercase: true },
  },
  { _id: false },
);

const orderSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    items: {
      type: [orderItemSchema],
      validate: [(items) => items.length > 0, "An order needs at least one course."],
    },
    subtotal: { type: Number, min: 0, required: true },
    discount: { type: Number, min: 0, default: 0 },
    total: { type: Number, min: 0, required: true },
    currency: { type: String, default: "USD", uppercase: true },
    status: {
      type: String,
      enum: ["pending_payment", "paid", "failed", "refunded"],
      default: "pending_payment",
      index: true,
    },
    paymentProvider: { type: String, default: null },
    paymentReference: { type: String, default: null },
    paidAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export default mongoose.model("Order", orderSchema);
