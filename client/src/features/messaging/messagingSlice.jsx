import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axiosInstance from "../../services/axios";

const apiError = (error, rejectWithValue) =>
  rejectWithValue({
    message: error.response?.data?.message || error.message || "Messaging request failed.",
    statusCode: error.response?.status,
  });

export const fetchConversations = createAsyncThunk(
  "messaging/fetchConversations",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get("/api/messages/conversations");
      return data?.data || [];
    } catch (error) {
      return apiError(error, rejectWithValue);
    }
  },
);

export const startConversation = createAsyncThunk(
  "messaging/startConversation",
  async (userId, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.post("/api/messages/conversations/direct", { userId });
      return data?.data;
    } catch (error) {
      return apiError(error, rejectWithValue);
    }
  },
);

export const fetchMessages = createAsyncThunk(
  "messaging/fetchMessages",
  async (conversationId, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get(
        `/api/messages/conversations/${conversationId}/messages`,
      );
      return { conversationId, messages: data?.data || [] };
    } catch (error) {
      return apiError(error, rejectWithValue);
    }
  },
);

export const sendMessage = createAsyncThunk(
  "messaging/sendMessage",
  async ({ conversationId, body, attachments = [], replyTo = null }, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.post(
        `/api/messages/conversations/${conversationId}/messages`,
        { body, attachments, replyTo },
      );
      return { conversationId, message: data?.data };
    } catch (error) {
      return apiError(error, rejectWithValue);
    }
  },
);

export const markConversationRead = createAsyncThunk(
  "messaging/markConversationRead",
  async (conversationId, { rejectWithValue }) => {
    try {
      await axiosInstance.put(`/api/messages/conversations/${conversationId}/read`);
      return conversationId;
    } catch (error) {
      return apiError(error, rejectWithValue);
    }
  },
);

const upsertMessage = (state, conversationId, message) => {
  if (!message?._id) return;
  const current = state.messagesByConversation[conversationId] || [];
  if (!current.some((item) => item._id === message._id)) current.push(message);
  state.messagesByConversation[conversationId] = current;
  const conversation = state.conversations.find((item) => item._id === conversationId);
  if (conversation) {
    conversation.lastMessagePreview = message.body || "Sent an attachment";
    conversation.lastMessageAt = message.createdAt;
  }
};

const messagingSlice = createSlice({
  name: "messaging",
  initialState: {
    conversations: [],
    messagesByConversation: {},
    activeConversationId: null,
    typingByConversation: {},
    status: "idle",
    messagesStatus: "idle",
    sendStatus: "idle",
    error: null,
  },
  reducers: {
    setActiveConversation: (state, action) => {
      state.activeConversationId = action.payload;
    },
    receiveMessage: (state, action) => {
      const { conversationId, message } = action.payload;
      upsertMessage(state, conversationId, message);
      const conversation = state.conversations.find((item) => item._id === conversationId);
      if (conversation && state.activeConversationId !== conversationId) {
        conversation.unreadCount = (conversation.unreadCount || 0) + 1;
      }
      state.conversations.sort(
        (left, right) => new Date(right.lastMessageAt) - new Date(left.lastMessageAt),
      );
    },
    receiveConversation: (state, action) => {
      if (action.payload?._id && !state.conversations.some((item) => item._id === action.payload._id)) {
        state.conversations.unshift(action.payload);
      }
    },
    setTyping: (state, action) => {
      const { conversationId, name, active } = action.payload;
      state.typingByConversation[conversationId] = active ? name : null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchConversations.pending, (state) => {
        state.status = "loading";
      })
      .addCase(fetchConversations.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.conversations = action.payload;
      })
      .addCase(fetchConversations.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload?.message;
      })
      .addCase(startConversation.fulfilled, (state, action) => {
        if (!state.conversations.some((item) => item._id === action.payload._id)) {
          state.conversations.unshift(action.payload);
        }
        state.activeConversationId = action.payload._id;
      })
      .addCase(fetchMessages.pending, (state) => {
        state.messagesStatus = "loading";
      })
      .addCase(fetchMessages.fulfilled, (state, action) => {
        state.messagesStatus = "succeeded";
        state.messagesByConversation[action.payload.conversationId] = action.payload.messages;
      })
      .addCase(sendMessage.pending, (state) => {
        state.sendStatus = "loading";
      })
      .addCase(sendMessage.fulfilled, (state, action) => {
        state.sendStatus = "succeeded";
        upsertMessage(state, action.payload.conversationId, action.payload.message);
      })
      .addCase(sendMessage.rejected, (state, action) => {
        state.sendStatus = "failed";
        state.error = action.payload?.message;
      })
      .addCase(markConversationRead.fulfilled, (state, action) => {
        const conversation = state.conversations.find((item) => item._id === action.payload);
        if (conversation) conversation.unreadCount = 0;
      });
  },
});

export const {
  receiveConversation,
  receiveMessage,
  setActiveConversation,
  setTyping,
} = messagingSlice.actions;
export default messagingSlice.reducer;
