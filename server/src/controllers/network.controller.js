import mongoose from "mongoose";
import User from "../models/auth.model.js";
import ProfessionalProfile from "../models/professional-profile.model.js";
import Connection from "../models/connection.model.js";
import SocialPost from "../models/social-post.model.js";
import SocialReaction from "../models/social-reaction.model.js";
import SocialComment from "../models/social-comment.model.js";
import Notification from "../models/notifications.model.js";
import { catchAsyncHandler } from "../middlewares/error_middleware.js";

const objectId = (value) => mongoose.Types.ObjectId.isValid(value);
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const connectionKey = (left, right) =>
  [String(left), String(right)].sort().join(":");

const cleanText = (value, maxLength) =>
  typeof value === "string" ? value.trim().slice(0, maxLength) : "";

const cleanStringList = (value, limit = 50) =>
  Array.isArray(value)
    ? [...new Set(value.map((item) => cleanText(item, 80)).filter(Boolean))].slice(
        0,
        limit,
      )
    : [];

const getAcceptedConnectionIds = async (userId) => {
  const connections = await Connection.find({
    status: "accepted",
    $or: [{ requester: userId }, { recipient: userId }],
  }).select("requester recipient");

  return connections.map((item) =>
    item.requester.toString() === userId.toString()
      ? item.recipient
      : item.requester,
  );
};

const getProfileAccess = async (viewerId, ownerId, visibility) => {
  if (viewerId.toString() === ownerId.toString() || visibility === "public") {
    return true;
  }
  if (visibility === "private") return false;
  return Boolean(
    await Connection.exists({
      connectionKey: connectionKey(viewerId, ownerId),
      status: "accepted",
    }),
  );
};

const addPostMetrics = async (posts, viewerId) => {
  const postIds = posts.map((post) => post._id);
  if (!postIds.length) return [];

  const [reactionGroups, commentGroups, viewerReactions] = await Promise.all([
    SocialReaction.aggregate([
      { $match: { postId: { $in: postIds } } },
      { $group: { _id: { postId: "$postId", type: "$type" }, count: { $sum: 1 } } },
    ]),
    SocialComment.aggregate([
      { $match: { postId: { $in: postIds } } },
      { $group: { _id: "$postId", count: { $sum: 1 } } },
    ]),
    SocialReaction.find({ postId: { $in: postIds }, userId: viewerId }).select(
      "postId type",
    ),
  ]);

  const reactionsByPost = new Map();
  reactionGroups.forEach(({ _id, count }) => {
    const key = _id.postId.toString();
    const current = reactionsByPost.get(key) || { total: 0, breakdown: {} };
    current.total += count;
    current.breakdown[_id.type] = count;
    reactionsByPost.set(key, current);
  });
  const commentsByPost = new Map(
    commentGroups.map((item) => [item._id.toString(), item.count]),
  );
  const viewerReactionByPost = new Map(
    viewerReactions.map((item) => [item.postId.toString(), item.type]),
  );

  return posts.map((post) => ({
    ...post.toObject(),
    reactions: reactionsByPost.get(post._id.toString()) || {
      total: 0,
      breakdown: {},
    },
    commentsCount: commentsByPost.get(post._id.toString()) || 0,
    viewerReaction: viewerReactionByPost.get(post._id.toString()) || null,
  }));
};

export const getMyProfessionalProfile = catchAsyncHandler(async (req, res) => {
  const profile = await ProfessionalProfile.findOne({ userId: req.user._id }).populate(
    "userId",
    "name email user_type profile_picture_url bio",
  );

  return res.status(200).json({
    message: "Professional profile fetched successfully.",
    data: profile,
  });
});

export const upsertProfessionalProfile = catchAsyncHandler(async (req, res) => {
  const update = {
    headline: cleanText(req.body.headline, 220),
    about: cleanText(req.body.about, 2600),
    location: cleanText(req.body.location, 120),
    industry: cleanText(req.body.industry, 120),
    website: cleanText(req.body.website, 500),
    bannerUrl: cleanText(req.body.bannerUrl, 500),
    skills: cleanStringList(req.body.skills),
    languages: cleanStringList(req.body.languages, 20),
    openToWork: Boolean(req.body.openToWork),
    providingServices: Boolean(req.body.providingServices),
    visibility: ["public", "connections", "private"].includes(
      req.body.visibility,
    )
      ? req.body.visibility
      : "public",
  };

  for (const field of ["experience", "education", "certifications"]) {
    if (Array.isArray(req.body[field])) update[field] = req.body[field].slice(0, 50);
  }

  const profile = await ProfessionalProfile.findOneAndUpdate(
    { userId: req.user._id },
    { $set: update, $setOnInsert: { userId: req.user._id } },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
  ).populate("userId", "name email user_type profile_picture_url bio");

  return res.status(200).json({
    message: "Professional profile saved.",
    data: profile,
  });
});

export const getProfessionalProfile = catchAsyncHandler(async (req, res) => {
  const { userId } = req.params;
  if (!objectId(userId)) {
    return res.status(400).json({ message: "Invalid user ID." });
  }

  const [user, profile] = await Promise.all([
    User.findById(userId).select("name user_type profile_picture_url bio"),
    ProfessionalProfile.findOne({ userId }),
  ]);
  if (!user) return res.status(404).json({ message: "User not found." });

  const visibility = profile?.visibility || "public";
  if (!(await getProfileAccess(req.user._id, user._id, visibility))) {
    return res.status(403).json({ message: "This profile is private." });
  }

  const edge = await Connection.findOne({
    connectionKey: connectionKey(req.user._id, user._id),
  }).select("status requester recipient");

  return res.status(200).json({
    message: "Professional profile fetched successfully.",
    data: { user, profile, connection: edge },
  });
});

export const discoverPeople = catchAsyncHandler(async (req, res) => {
  const search = cleanText(req.query.search, 100);
  const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 50);
  const query = { _id: { $ne: req.user._id } };
  if (search) query.name = { $regex: escapeRegex(search), $options: "i" };

  const users = await User.find(query)
    .select("name user_type profile_picture_url bio")
    .sort({ createdAt: -1 })
    .limit(limit);
  const userIds = users.map((user) => user._id);
  const [profiles, edges] = await Promise.all([
    ProfessionalProfile.find({ userId: { $in: userIds } }).select(
      "userId headline location industry skills openToWork",
    ),
    Connection.find({
      $or: [
        { requester: req.user._id, recipient: { $in: userIds } },
        { recipient: req.user._id, requester: { $in: userIds } },
      ],
    }).select("requester recipient status"),
  ]);

  const profilesByUser = new Map(
    profiles.map((profile) => [profile.userId.toString(), profile]),
  );
  const edgeByUser = new Map();
  edges.forEach((edge) => {
    const otherId =
      edge.requester.toString() === req.user._id.toString()
        ? edge.recipient.toString()
        : edge.requester.toString();
    edgeByUser.set(otherId, edge);
  });

  return res.status(200).json({
    message: "People fetched successfully.",
    data: users.map((user) => ({
      ...user.toObject(),
      professionalProfile: profilesByUser.get(user._id.toString()) || null,
      connection: edgeByUser.get(user._id.toString()) || null,
    })),
  });
});

export const sendConnectionRequest = catchAsyncHandler(async (req, res) => {
  const { userId } = req.body;
  if (!objectId(userId) || userId === req.user._id.toString()) {
    return res.status(400).json({ message: "Choose a valid person to connect with." });
  }
  const recipient = await User.findById(userId).select("name");
  if (!recipient) return res.status(404).json({ message: "User not found." });

  const key = connectionKey(req.user._id, userId);
  const existing = await Connection.findOne({ connectionKey: key });
  if (existing?.status === "blocked") {
    return res.status(403).json({ message: "This connection is unavailable." });
  }
  if (["pending", "accepted"].includes(existing?.status)) {
    return res.status(409).json({ message: "A connection already exists." });
  }

  const edge = await Connection.findOneAndUpdate(
    { connectionKey: key },
    {
      connectionKey: key,
      requester: req.user._id,
      recipient: userId,
      status: "pending",
      actionedBy: null,
      respondedAt: null,
    },
    { new: true, upsert: true, runValidators: true },
  );

  await Notification.create({
    userId,
    message: `${req.user.name} sent you a connection request.`,
    type: "connection",
    link: "/network/people",
  });

  return res.status(201).json({ message: "Connection request sent.", data: edge });
});

export const respondToConnection = catchAsyncHandler(async (req, res) => {
  const { connectionId } = req.params;
  const { action } = req.body;
  if (!objectId(connectionId) || !["accepted", "declined"].includes(action)) {
    return res.status(400).json({ message: "Invalid connection response." });
  }

  const edge = await Connection.findOne({
    _id: connectionId,
    recipient: req.user._id,
    status: "pending",
  });
  if (!edge) return res.status(404).json({ message: "Request not found." });

  edge.status = action;
  edge.actionedBy = req.user._id;
  edge.respondedAt = new Date();
  await edge.save();
  await edge.populate("requester recipient", "name user_type profile_picture_url bio");

  await Notification.create({
    userId: edge.requester,
    message: `${req.user.name} ${action === "accepted" ? "accepted" : "declined"} your connection request.`,
    type: "connection",
    link: `/network/profile/${req.user._id}`,
  });

  return res.status(200).json({ message: `Connection ${action}.`, data: edge });
});

export const getConnections = catchAsyncHandler(async (req, res) => {
  const edges = await Connection.find({
    $or: [{ requester: req.user._id }, { recipient: req.user._id }],
  })
    .sort({ updatedAt: -1 })
    .populate("requester recipient", "name user_type profile_picture_url bio");

  const data = { accepted: [], incoming: [], outgoing: [] };
  edges.forEach((edge) => {
    const isRequester = edge.requester._id.toString() === req.user._id.toString();
    if (edge.status === "accepted") data.accepted.push(edge);
    if (edge.status === "pending" && isRequester) data.outgoing.push(edge);
    if (edge.status === "pending" && !isRequester) data.incoming.push(edge);
  });

  return res.status(200).json({ message: "Connections fetched successfully.", data });
});

export const removeConnection = catchAsyncHandler(async (req, res) => {
  const { connectionId } = req.params;
  if (!objectId(connectionId)) {
    return res.status(400).json({ message: "Invalid connection ID." });
  }
  const removed = await Connection.findOneAndDelete({
    _id: connectionId,
    $or: [{ requester: req.user._id }, { recipient: req.user._id }],
    status: { $ne: "blocked" },
  });
  if (!removed) return res.status(404).json({ message: "Connection not found." });
  return res.status(200).json({ message: "Connection removed." });
});

export const createPost = catchAsyncHandler(async (req, res) => {
  const content = cleanText(req.body.content, 3000);
  const media = Array.isArray(req.body.media) ? req.body.media.slice(0, 4) : [];
  if (!content && !media.length && !req.body.courseRef) {
    return res.status(400).json({ message: "Write something or attach content." });
  }

  const post = await SocialPost.create({
    author: req.user._id,
    content,
    media,
    visibility: ["public", "connections", "private"].includes(
      req.body.visibility,
    )
      ? req.body.visibility
      : "public",
    kind: ["post", "article", "course", "certificate", "job"].includes(
      req.body.kind,
    )
      ? req.body.kind
      : "post",
    courseRef: objectId(req.body.courseRef) ? req.body.courseRef : null,
    sharedPost: objectId(req.body.sharedPost) ? req.body.sharedPost : null,
  });
  await post.populate("author", "name user_type profile_picture_url bio");

  return res.status(201).json({
    message: "Post published.",
    data: (await addPostMetrics([post], req.user._id))[0],
  });
});

export const getFeed = catchAsyncHandler(async (req, res) => {
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 15, 1), 50);
  const connectionIds = await getAcceptedConnectionIds(req.user._id);
  const query = {
    $or: [
      { author: req.user._id },
      { visibility: "public" },
      { visibility: "connections", author: { $in: connectionIds } },
    ],
  };
  const [posts, total] = await Promise.all([
    SocialPost.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("author", "name user_type profile_picture_url bio")
      .populate("courseRef", "title image price currency")
      .populate({
        path: "sharedPost",
        populate: { path: "author", select: "name user_type profile_picture_url" },
      }),
    SocialPost.countDocuments(query),
  ]);

  return res.status(200).json({
    message: "Feed fetched successfully.",
    data: await addPostMetrics(posts, req.user._id),
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
});

export const getUserPosts = catchAsyncHandler(async (req, res) => {
  const { userId } = req.params;
  if (!objectId(userId)) return res.status(400).json({ message: "Invalid user ID." });
  const isOwner = userId === req.user._id.toString();
  const connectionIds = await getAcceptedConnectionIds(req.user._id);
  const isConnected = connectionIds.some((id) => id.toString() === userId);
  const visibility = isOwner
    ? {}
    : { visibility: { $in: isConnected ? ["public", "connections"] : ["public"] } };
  const posts = await SocialPost.find({ author: userId, ...visibility })
    .sort({ createdAt: -1 })
    .limit(30)
    .populate("author", "name user_type profile_picture_url bio")
    .populate("courseRef", "title image price currency");
  return res.status(200).json({
    message: "Posts fetched successfully.",
    data: await addPostMetrics(posts, req.user._id),
  });
});

export const deletePost = catchAsyncHandler(async (req, res) => {
  const post = await SocialPost.findById(req.params.postId).select("author");
  if (!post) return res.status(404).json({ message: "Post not found." });
  if (
    req.user.user_type !== "admin" &&
    post.author.toString() !== req.user._id.toString()
  ) {
    return res.status(403).json({ message: "You cannot delete this post." });
  }
  await Promise.all([
    SocialPost.deleteOne({ _id: post._id }),
    SocialReaction.deleteMany({ postId: post._id }),
    SocialComment.deleteMany({ postId: post._id }),
  ]);
  return res.status(200).json({ message: "Post deleted." });
});

export const toggleReaction = catchAsyncHandler(async (req, res) => {
  const { postId } = req.params;
  const type = req.body.type || "like";
  if (
    !objectId(postId) ||
    !["like", "celebrate", "support", "love", "insightful", "curious"].includes(
      type,
    )
  ) {
    return res.status(400).json({ message: "Invalid reaction." });
  }
  if (!(await SocialPost.exists({ _id: postId }))) {
    return res.status(404).json({ message: "Post not found." });
  }

  const existing = await SocialReaction.findOne({ postId, userId: req.user._id });
  let viewerReaction = type;
  if (existing?.type === type) {
    await existing.deleteOne();
    viewerReaction = null;
  } else if (existing) {
    existing.type = type;
    await existing.save();
  } else {
    await SocialReaction.create({ postId, userId: req.user._id, type });
  }

  const groups = await SocialReaction.aggregate([
    { $match: { postId: new mongoose.Types.ObjectId(postId) } },
    { $group: { _id: "$type", count: { $sum: 1 } } },
  ]);
  const breakdown = Object.fromEntries(groups.map((item) => [item._id, item.count]));
  const total = groups.reduce((sum, item) => sum + item.count, 0);
  return res.status(200).json({
    message: viewerReaction ? "Reaction saved." : "Reaction removed.",
    data: { viewerReaction, reactions: { total, breakdown } },
  });
});

export const addComment = catchAsyncHandler(async (req, res) => {
  const { postId } = req.params;
  const content = cleanText(req.body.content, 1250);
  if (!objectId(postId) || !content) {
    return res.status(400).json({ message: "A valid post and comment are required." });
  }
  if (!(await SocialPost.exists({ _id: postId }))) {
    return res.status(404).json({ message: "Post not found." });
  }
  const comment = await SocialComment.create({
    postId,
    author: req.user._id,
    content,
    parentComment: objectId(req.body.parentComment)
      ? req.body.parentComment
      : null,
  });
  await comment.populate("author", "name user_type profile_picture_url");
  return res.status(201).json({ message: "Comment added.", data: comment });
});

export const getComments = catchAsyncHandler(async (req, res) => {
  const { postId } = req.params;
  if (!objectId(postId)) return res.status(400).json({ message: "Invalid post ID." });
  const comments = await SocialComment.find({ postId })
    .sort({ createdAt: 1 })
    .limit(200)
    .populate("author", "name user_type profile_picture_url");
  return res.status(200).json({ message: "Comments fetched.", data: comments });
});
