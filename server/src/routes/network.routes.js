import express from "express";
import { checkAuth } from "../middlewares/auth_middleware.js";
import {
  addComment,
  createPost,
  deletePost,
  discoverPeople,
  getComments,
  getConnections,
  getFeed,
  getMyProfessionalProfile,
  getProfessionalProfile,
  getUserPosts,
  removeConnection,
  respondToConnection,
  sendConnectionRequest,
  toggleReaction,
  upsertProfessionalProfile,
} from "../controllers/network.controller.js";

const router = express.Router();

router.use(checkAuth);

router.get("/profile/me", getMyProfessionalProfile);
router.put("/profile/me", upsertProfessionalProfile);
router.get("/profile/:userId", getProfessionalProfile);
router.get("/people", discoverPeople);

router.get("/connections", getConnections);
router.post("/connections", sendConnectionRequest);
router.patch("/connections/:connectionId", respondToConnection);
router.delete("/connections/:connectionId", removeConnection);

router.get("/feed", getFeed);
router.post("/posts", createPost);
router.get("/posts/user/:userId", getUserPosts);
router.delete("/posts/:postId", deletePost);
router.put("/posts/:postId/reaction", toggleReaction);
router.get("/posts/:postId/comments", getComments);
router.post("/posts/:postId/comments", addComment);

export default router;
