import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axiosInstance from "../../services/axios";

const apiError = (error, rejectWithValue) =>
  rejectWithValue({
    message:
      error.response?.data?.message || error.message || "The request could not be completed.",
    statusCode: error.response?.status,
  });

export const fetchFeed = createAsyncThunk(
  "network/fetchFeed",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get("/api/network/feed");
      return data?.data || [];
    } catch (error) {
      return apiError(error, rejectWithValue);
    }
  },
);

export const publishPost = createAsyncThunk(
  "network/publishPost",
  async (payload, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.post("/api/network/posts", payload);
      return data?.data;
    } catch (error) {
      return apiError(error, rejectWithValue);
    }
  },
);

export const reactToPost = createAsyncThunk(
  "network/reactToPost",
  async ({ postId, type = "like" }, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.put(
        `/api/network/posts/${postId}/reaction`,
        { type },
      );
      return { postId, ...data.data };
    } catch (error) {
      return apiError(error, rejectWithValue);
    }
  },
);

export const fetchPostComments = createAsyncThunk(
  "network/fetchPostComments",
  async (postId, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get(
        `/api/network/posts/${postId}/comments`,
      );
      return { postId, comments: data?.data || [] };
    } catch (error) {
      return apiError(error, rejectWithValue);
    }
  },
);

export const commentOnPost = createAsyncThunk(
  "network/commentOnPost",
  async ({ postId, content }, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.post(
        `/api/network/posts/${postId}/comments`,
        { content },
      );
      return { postId, comment: data?.data };
    } catch (error) {
      return apiError(error, rejectWithValue);
    }
  },
);

export const fetchPeople = createAsyncThunk(
  "network/fetchPeople",
  async (search = "", { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get("/api/network/people", {
        params: { search },
      });
      return data?.data || [];
    } catch (error) {
      return apiError(error, rejectWithValue);
    }
  },
);

export const fetchConnections = createAsyncThunk(
  "network/fetchConnections",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get("/api/network/connections");
      return data?.data || { accepted: [], incoming: [], outgoing: [] };
    } catch (error) {
      return apiError(error, rejectWithValue);
    }
  },
);

export const requestConnection = createAsyncThunk(
  "network/requestConnection",
  async (userId, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.post("/api/network/connections", {
        userId,
      });
      return { userId, connection: data?.data };
    } catch (error) {
      return apiError(error, rejectWithValue);
    }
  },
);

export const answerConnection = createAsyncThunk(
  "network/answerConnection",
  async ({ connectionId, action }, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.patch(
        `/api/network/connections/${connectionId}`,
        { action },
      );
      return data?.data;
    } catch (error) {
      return apiError(error, rejectWithValue);
    }
  },
);

export const fetchMyProfessionalProfile = createAsyncThunk(
  "network/fetchMyProfessionalProfile",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get("/api/network/profile/me");
      return data?.data;
    } catch (error) {
      return apiError(error, rejectWithValue);
    }
  },
);

export const saveProfessionalProfile = createAsyncThunk(
  "network/saveProfessionalProfile",
  async (payload, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.put("/api/network/profile/me", payload);
      return data?.data;
    } catch (error) {
      return apiError(error, rejectWithValue);
    }
  },
);

export const fetchProfessionalProfile = createAsyncThunk(
  "network/fetchProfessionalProfile",
  async (userId, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get(`/api/network/profile/${userId}`);
      return data?.data;
    } catch (error) {
      return apiError(error, rejectWithValue);
    }
  },
);

export const fetchProfilePosts = createAsyncThunk(
  "network/fetchProfilePosts",
  async (userId, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get(`/api/network/posts/user/${userId}`);
      return data?.data || [];
    } catch (error) {
      return apiError(error, rejectWithValue);
    }
  },
);

const replacePost = (state, postId, updater) => {
  const post = state.feed.find((item) => item._id === postId);
  if (post) updater(post);
  const profilePost = state.profilePosts.find((item) => item._id === postId);
  if (profilePost) updater(profilePost);
};

const networkSlice = createSlice({
  name: "network",
  initialState: {
    feed: [],
    people: [],
    connections: { accepted: [], incoming: [], outgoing: [] },
    commentsByPost: {},
    myProfile: null,
    viewedProfile: null,
    profilePosts: [],
    feedStatus: "idle",
    peopleStatus: "idle",
    profileStatus: "idle",
    publishStatus: "idle",
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchFeed.pending, (state) => {
        state.feedStatus = "loading";
      })
      .addCase(fetchFeed.fulfilled, (state, action) => {
        state.feedStatus = "succeeded";
        state.feed = action.payload;
      })
      .addCase(fetchFeed.rejected, (state, action) => {
        state.feedStatus = "failed";
        state.error = action.payload?.message;
      })
      .addCase(publishPost.pending, (state) => {
        state.publishStatus = "loading";
      })
      .addCase(publishPost.fulfilled, (state, action) => {
        state.publishStatus = "succeeded";
        if (action.payload) state.feed.unshift(action.payload);
      })
      .addCase(publishPost.rejected, (state, action) => {
        state.publishStatus = "failed";
        state.error = action.payload?.message;
      })
      .addCase(reactToPost.fulfilled, (state, action) => {
        replacePost(state, action.payload.postId, (post) => {
          post.viewerReaction = action.payload.viewerReaction;
          post.reactions = action.payload.reactions;
        });
      })
      .addCase(fetchPostComments.fulfilled, (state, action) => {
        state.commentsByPost[action.payload.postId] = action.payload.comments;
      })
      .addCase(commentOnPost.fulfilled, (state, action) => {
        const comments = state.commentsByPost[action.payload.postId] || [];
        comments.push(action.payload.comment);
        state.commentsByPost[action.payload.postId] = comments;
        replacePost(state, action.payload.postId, (post) => {
          post.commentsCount = (post.commentsCount || 0) + 1;
        });
      })
      .addCase(fetchPeople.pending, (state) => {
        state.peopleStatus = "loading";
      })
      .addCase(fetchPeople.fulfilled, (state, action) => {
        state.peopleStatus = "succeeded";
        state.people = action.payload;
      })
      .addCase(fetchPeople.rejected, (state, action) => {
        state.peopleStatus = "failed";
        state.error = action.payload?.message;
      })
      .addCase(fetchConnections.fulfilled, (state, action) => {
        state.connections = action.payload;
      })
      .addCase(requestConnection.fulfilled, (state, action) => {
        const person = state.people.find((item) => item._id === action.payload.userId);
        if (person) person.connection = action.payload.connection;
      })
      .addCase(answerConnection.fulfilled, (state, action) => {
        state.connections.incoming = state.connections.incoming.filter(
          (item) => item._id !== action.payload._id,
        );
        if (action.payload.status === "accepted") {
          state.connections.accepted.unshift(action.payload);
        }
      })
      .addCase(fetchMyProfessionalProfile.pending, (state) => {
        state.profileStatus = "loading";
      })
      .addCase(fetchMyProfessionalProfile.fulfilled, (state, action) => {
        state.profileStatus = "succeeded";
        state.myProfile = action.payload;
      })
      .addCase(saveProfessionalProfile.fulfilled, (state, action) => {
        state.myProfile = action.payload;
      })
      .addCase(fetchProfessionalProfile.pending, (state) => {
        state.profileStatus = "loading";
      })
      .addCase(fetchProfessionalProfile.fulfilled, (state, action) => {
        state.profileStatus = "succeeded";
        state.viewedProfile = action.payload;
      })
      .addCase(fetchProfilePosts.fulfilled, (state, action) => {
        state.profilePosts = action.payload;
      });
  },
});

export default networkSlice.reducer;
