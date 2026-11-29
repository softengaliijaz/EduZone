import { configureStore } from "@reduxjs/toolkit";
import authReducer from ".././features/auth/authSlice";
import contactUsReducer from "../features/contact-us/contactUsSlice";
import { blogReducer } from "../features/admin/blogSlice";
import courseReducer from "../features/admin/courseSlice";
import enrollReducer from "../features/course/enrollSlice";
import commentReducer from "../features/post-interactions/commentSlice";
import likeReducer from "../features/post-interactions/likesSlice";
import userReducer from "../features/auth/userApiSlice";
import analyticsReducer from "../features/analytics/analyticsSlice";
import marketplaceReducer from "../features/marketplace/marketplaceSlice";
import networkReducer from "../features/network/networkSlice";
import messagingReducer from "../features/messaging/messagingSlice";
import jobsReducer from "../features/jobs/jobsSlice";

const store = configureStore({
  reducer: {
    auth: authReducer,
    contactUs: contactUsReducer,
    blogs: blogReducer,
    course: courseReducer,
    enroll: enrollReducer,
    comment: commentReducer,
    likes: likeReducer,
    user: userReducer,
    analytics: analyticsReducer,
    marketplace: marketplaceReducer,
    network: networkReducer,
    messaging: messagingReducer,
    jobs: jobsReducer,
  },
});

export default store;
