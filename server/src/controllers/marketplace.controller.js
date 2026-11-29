import mongoose from "mongoose";
import Course from "../models/course.model.js";
import Enrollment from "../models/enrollment.model.js";
import Order from "../models/order.model.js";
import Wishlist from "../models/wishlist.model.js";
import Notification from "../models/notifications.model.js";
import { catchAsyncHandler } from "../middlewares/error_middleware.js";

const courseSelection =
  "title subtitle image price originalPrice currency status courseCreatedBy";

const normalizeCourseIds = (courseIds) =>
  Array.isArray(courseIds)
    ? [...new Set(courseIds.map((id) => String(id)))]
    : [];

const isValidCourseList = (courseIds) =>
  Array.isArray(courseIds) &&
  courseIds.length > 0 &&
  courseIds.length <= 20 &&
  courseIds.every((id) => mongoose.Types.ObjectId.isValid(id));

export const getWishlist = catchAsyncHandler(async (req, res) => {
  const entries = await Wishlist.find({ userId: req.user._id })
    .sort({ createdAt: -1 })
    .populate({
      path: "courseId",
      select: courseSelection,
      populate: { path: "courseCreatedBy", select: "name" },
    });

  return res.status(200).json({
    message: "Wishlist fetched successfully",
    data: entries.filter((entry) => entry.courseId),
  });
});

export const addToWishlist = catchAsyncHandler(async (req, res) => {
  const { courseId } = req.body;
  if (!mongoose.Types.ObjectId.isValid(courseId)) {
    return res.status(400).json({ message: "Invalid course ID." });
  }

  const course = await Course.findById(courseId).select("_id status");
  if (!course || ["draft", "archived"].includes(course.status)) {
    return res.status(404).json({ message: "Course not found." });
  }

  const entry = await Wishlist.findOneAndUpdate(
    { userId: req.user._id, courseId },
    { $setOnInsert: { userId: req.user._id, courseId } },
    { new: true, upsert: true, setDefaultsOnInsert: true },
  ).populate({
    path: "courseId",
    select: courseSelection,
    populate: { path: "courseCreatedBy", select: "name" },
  });

  return res.status(201).json({
    message: "Course saved to your wishlist.",
    data: entry,
  });
});

export const removeFromWishlist = catchAsyncHandler(async (req, res) => {
  const { courseId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(courseId)) {
    return res.status(400).json({ message: "Invalid course ID." });
  }

  await Wishlist.findOneAndDelete({ userId: req.user._id, courseId });
  return res.status(200).json({ message: "Course removed from your wishlist." });
});

export const getMyOrders = catchAsyncHandler(async (req, res) => {
  const orders = await Order.find({ userId: req.user._id })
    .sort({ createdAt: -1 })
    .populate("items.courseId", "title image status");

  return res.status(200).json({
    message: "Orders fetched successfully",
    data: orders,
  });
});

export const createCheckout = catchAsyncHandler(async (req, res) => {
  const courseIds = normalizeCourseIds(req.body?.courseIds);
  if (!isValidCourseList(courseIds)) {
    return res.status(400).json({
      message: "Choose between 1 and 20 valid courses to continue.",
    });
  }

  const [courses, enrollments] = await Promise.all([
    Course.find({
      _id: { $in: courseIds },
      status: { $nin: ["draft", "archived"] },
    })
      .select(courseSelection)
      .populate("courseCreatedBy", "name"),
    Enrollment.find({ userId: req.user._id, courseId: { $in: courseIds } }).select(
      "courseId",
    ),
  ]);

  const enrolledIds = new Set(
    enrollments.map((entry) => entry.courseId.toString()),
  );
  const purchasableCourses = courses.filter(
    (course) => !enrolledIds.has(course._id.toString()),
  );

  if (!purchasableCourses.length) {
    return res.status(409).json({
      message: "You already own every course in this checkout.",
    });
  }

  const currencies = new Set(
    purchasableCourses.map((course) => course.currency || "USD"),
  );
  if (currencies.size > 1) {
    return res.status(400).json({
      message: "Courses with different currencies cannot share one checkout.",
    });
  }

  const currency = [...currencies][0] || "USD";
  const items = purchasableCourses.map((course) => ({
    courseId: course._id,
    title: course.title,
    instructorName: course.courseCreatedBy?.name || "EduZone Instructor",
    image: course.image,
    price: Number(course.price) || 0,
    currency,
  }));
  const subtotal = items.reduce((sum, item) => sum + item.price, 0);
  const isFreeCheckout = subtotal === 0;

  const order = await Order.create({
    userId: req.user._id,
    items,
    subtotal,
    total: subtotal,
    currency,
    status: isFreeCheckout ? "paid" : "pending_payment",
    paymentProvider: isFreeCheckout ? "free" : null,
    paymentReference: isFreeCheckout ? `FREE-${Date.now()}` : null,
    paidAt: isFreeCheckout ? new Date() : null,
  });

  if (isFreeCheckout) {
    await Enrollment.bulkWrite(
      items.map((item) => ({
        updateOne: {
          filter: { userId: req.user._id, courseId: item.courseId },
          update: {
            $setOnInsert: { userId: req.user._id, courseId: item.courseId },
          },
          upsert: true,
        },
      })),
    );

    await Wishlist.deleteMany({
      userId: req.user._id,
      courseId: { $in: items.map((item) => item.courseId) },
    });

    await Notification.create({
      userId: req.user._id,
      message: `Your EduZone checkout is complete. ${items.length} course${
        items.length === 1 ? " is" : "s are"
      } ready to learn.`,
      type: "enrollment",
      link: "/user/learning-room",
    });
  }

  return res.status(201).json({
    message: isFreeCheckout
      ? "Checkout complete. Your courses are ready."
      : "Order created. Connect a payment provider to complete this purchase.",
    data: order,
    paymentRequired: !isFreeCheckout,
    skippedOwnedCourseIds: [...enrolledIds],
  });
});
