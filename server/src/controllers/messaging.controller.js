import mongoose from "mongoose";
import Conversation from "../models/conversation.model.js";
import Message from "../models/message.model.js";
import Connection from "../models/connection.model.js";
import User from "../models/auth.model.js";
import Notification from "../models/notifications.model.js";
import { catchAsyncHandler } from "../middlewares/error_middleware.js";

const isObjectId = (value) => mongoose.Types.ObjectId.isValid(value);
const directKey = (left, right) => [String(left), String(right)].sort().join(":");
const cleanText = (value, maxLength) =>
  typeof value === "string" ? value.trim().slice(0, maxLength) : "";

const populateConversation = (query) =>
  query.populate("participants", "name email user_type profile_picture_url bio");

const getConversationForMember = async (conversationId, userId) => {
  if (!isObjectId(conversationId)) return null;
  return populateConversation(
    Conversation.findOne({ _id: conversationId, participants: userId }),
  );
};

export const listConversations = catchAsyncHandler(async (req, res) => {
  const conversations = await populateConversation(
    Conversation.find({
      participants: req.user._id,
      archivedBy: { $ne: req.user._id },
    }).sort({ lastMessageAt: -1 }),
  );

  const ids = conversations.map((item) => item._id);
  const unread = ids.length
    ? await Message.aggregate([
        {
          $match: {
            conversationId: { $in: ids },
            senderId: { $ne: req.user._id },
            "readBy.userId": { $ne: req.user._id },
            deletedAt: null,
          },
        },
        { $group: { _id: "$conversationId", count: { $sum: 1 } } },
      ])
    : [];
  const unreadByConversation = new Map(
    unread.map((item) => [item._id.toString(), item.count]),
  );

  return res.status(200).json({
    message: "Conversations fetched successfully.",
    data: conversations.map((item) => ({
      ...item.toObject(),
      unreadCount: unreadByConversation.get(item._id.toString()) || 0,
    })),
  });
});

export const startDirectConversation = catchAsyncHandler(async (req, res) => {
  const userId = req.body.userId;
  if (!isObjectId(userId) || userId === req.user._id.toString()) {
    return res.status(400).json({ message: "Choose another valid member." });
  }

  const [member, connected] = await Promise.all([
    User.findById(userId).select("_id"),
    Connection.exists({
      connectionKey: directKey(req.user._id, userId),
      status: "accepted",
    }),
  ]);
  if (!member) return res.status(404).json({ message: "Member not found." });
  if (!connected && req.user.user_type !== "admin") {
    return res.status(403).json({ message: "Connect with this member before messaging." });
  }

  const key = directKey(req.user._id, userId);
  let conversation = await Conversation.findOne({ participantKey: key });
  let created = false;
  if (!conversation) {
    conversation = await Conversation.create({
      type: "direct",
      participantKey: key,
      participants: [req.user._id, userId],
      createdBy: req.user._id,
    });
    created = true;
  }

  conversation = await populateConversation(Conversation.findById(conversation._id));
  if (created) {
    const io = req.app.get("io");
    conversation.participants.forEach((participant) =>
      io?.to(`user:${participant._id}`).emit("conversation:created", conversation),
    );
  }

  return res.status(created ? 201 : 200).json({
    message: created ? "Conversation started." : "Conversation fetched.",
    data: { ...conversation.toObject(), unreadCount: 0 },
  });
});

export const getMessages = catchAsyncHandler(async (req, res) => {
  const conversation = await getConversationForMember(
    req.params.conversationId,
    req.user._id,
  );
  if (!conversation) return res.status(404).json({ message: "Conversation not found." });

  const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 100);
  const filter = { conversationId: conversation._id };
  if (req.query.before && isObjectId(req.query.before)) {
    filter._id = { $lt: req.query.before };
  }

  const messages = await Message.find(filter)
    .sort({ _id: -1 })
    .limit(limit)
    .populate("senderId", "name user_type profile_picture_url")
    .populate("replyTo", "body senderId");

  return res.status(200).json({
    message: "Messages fetched successfully.",
    data: messages.reverse(),
  });
});

export const sendMessage = catchAsyncHandler(async (req, res) => {
  const conversation = await getConversationForMember(
    req.params.conversationId,
    req.user._id,
  );
  if (!conversation) return res.status(404).json({ message: "Conversation not found." });

  const body = cleanText(req.body.body, 5000);
  const attachments = Array.isArray(req.body.attachments)
    ? req.body.attachments
        .filter((item) => item?.url)
        .slice(0, 10)
        .map((item) => ({
          url: cleanText(item.url, 1000),
          name: cleanText(item.name, 255) || "Attachment",
          mimeType: cleanText(item.mimeType, 120),
          size: Math.max(Number(item.size) || 0, 0),
        }))
    : [];
  if (!body && !attachments.length) {
    return res.status(400).json({ message: "Write a message or add an attachment." });
  }

  const message = await Message.create({
    conversationId: conversation._id,
    senderId: req.user._id,
    body,
    attachments,
    replyTo: isObjectId(req.body.replyTo) ? req.body.replyTo : null,
    readBy: [{ userId: req.user._id, readAt: new Date() }],
  });
  await Conversation.findByIdAndUpdate(conversation._id, {
    lastMessagePreview: body || `Sent ${attachments.length} attachment${attachments.length === 1 ? "" : "s"}`,
    lastMessageSender: req.user._id,
    lastMessageAt: message.createdAt,
    $pull: { archivedBy: { $in: conversation.participants.map((item) => item._id) } },
  });

  const populated = await Message.findById(message._id)
    .populate("senderId", "name user_type profile_picture_url")
    .populate("replyTo", "body senderId");
  const recipients = conversation.participants.filter(
    (participant) => participant._id.toString() !== req.user._id.toString(),
  );
  await Notification.insertMany(
    recipients.map((participant) => ({
      userId: participant._id,
      type: "message",
      message: `${req.user.name} sent you a message.`,
      link: `/messages/${conversation._id}`,
    })),
  );

  const io = req.app.get("io");
  conversation.participants.forEach((participant) =>
    io?.to(`user:${participant._id}`).emit("message:new", {
      conversationId: conversation._id,
      message: populated,
    }),
  );

  return res.status(201).json({ message: "Message sent.", data: populated });
});

export const markConversationRead = catchAsyncHandler(async (req, res) => {
  const conversation = await getConversationForMember(
    req.params.conversationId,
    req.user._id,
  );
  if (!conversation) return res.status(404).json({ message: "Conversation not found." });

  const readAt = new Date();
  await Message.updateMany(
    {
      conversationId: conversation._id,
      senderId: { $ne: req.user._id },
      "readBy.userId": { $ne: req.user._id },
    },
    { $push: { readBy: { userId: req.user._id, readAt } } },
  );

  req.app.get("io")?.to(`conversation:${conversation._id}`).emit("message:read", {
    conversationId: conversation._id,
    userId: req.user._id,
    readAt,
  });
  return res.status(200).json({ message: "Conversation marked as read." });
});

export const setConversationPreference = catchAsyncHandler(async (req, res) => {
  const conversation = await getConversationForMember(
    req.params.conversationId,
    req.user._id,
  );
  if (!conversation) return res.status(404).json({ message: "Conversation not found." });

  const field = req.body.action === "archive" ? "archivedBy" : "mutedBy";
  const enabled = req.body.enabled !== false;
  const update = enabled
    ? { $addToSet: { [field]: req.user._id } }
    : { $pull: { [field]: req.user._id } };
  await Conversation.findByIdAndUpdate(conversation._id, update);
  return res.status(200).json({ message: `Conversation ${req.body.action || "mute"} updated.` });
});
