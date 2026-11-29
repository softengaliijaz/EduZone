import express from "express";
import { checkAuth } from "../middlewares/auth_middleware.js";
import {
  getMessages,
  listConversations,
  markConversationRead,
  sendMessage,
  setConversationPreference,
  startDirectConversation,
} from "../controllers/messaging.controller.js";

const router = express.Router();
router.use(checkAuth);

router.get("/conversations", listConversations);
router.post("/conversations/direct", startDirectConversation);
router.patch("/conversations/:conversationId/preferences", setConversationPreference);
router.get("/conversations/:conversationId/messages", getMessages);
router.post("/conversations/:conversationId/messages", sendMessage);
router.put("/conversations/:conversationId/read", markConversationRead);

export default router;
