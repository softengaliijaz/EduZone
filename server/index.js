import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, ".env") });
dotenv.config();

import express from "express";
import { createServer } from "http";
import { Server as SocketServer } from "socket.io";
import mongoose from "mongoose";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import connectToDatabase from "./src/config/server.js";
import registeredRouters from "./src/routes/index.js";
import { globalErrorHandler } from "./src/middlewares/global_error_handler.js";
import env, { getProductionEnvIssues } from "./src/config/env.js";
import {
  ensureUploadsDirectory,
  getUploadsDirectory,
} from "./src/config/uploads.js";
import {
  createRateLimiter,
  sanitizeBody,
  securityHeaders,
} from "./src/middlewares/security_middleware.js";
import { verifyAccessToken } from "./src/utils/token.js";
import User from "./src/models/auth.model.js";
import Conversation from "./src/models/conversation.model.js";
import { findActiveSessionById } from "./src/services/session.service.js";
import { csrfProtection } from "./src/middlewares/csrf_middleware.js";

const app = express();
const httpServer = createServer(app);
const PORT = env.port;

ensureUploadsDirectory();

if (env.nodeEnv === "production") {
  const issues = getProductionEnvIssues();
  if (issues.length > 0) {
    throw new Error(`Invalid production environment: ${issues.join("; ")}.`);
  }
}

const clientUrl = env.clientUrl;

app.use(
  cors({
    origin: (origin, callback) => {
      const allowedOrigins = [
        clientUrl,
        "http://localhost:5173",
        "https://eduzone-web.vercel.app",
      ];

      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      callback(new Error(`CORS blocked: ${origin}`));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

/* ===================== MIDDLEWARE ===================== */
app.set("trust proxy", 1);
app.use(securityHeaders);
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
    contentSecurityPolicy: false,
  }),
);
app.use(createRateLimiter({ windowMs: 15 * 60 * 1000, max: 300 }));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(cookieParser());
app.use(sanitizeBody);
app.use(csrfProtection);

/* ===================== STATIC ===================== */
app.use(
  "/uploads",
  express.static(getUploadsDirectory(), {
    maxAge: "7d",
    setHeaders: (res) => {
      res.setHeader("Cache-Control", "public, max-age=604800");
    },
  }),
);

/* ===================== VIEWS ===================== */
app.set("json spaces", 2);
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "template", "custom"));

app.get("/", (req, res) => {
  res.render("documentation", {
    data: {
      greeting: "Hello World!",
      environment: process.env.NODE_ENV || "development",
      serverTime: new Date().toISOString(),
      version: process.env.npm_package_version || "1.0.0",
    },
    documentation: "https://documenter.getpostman.com/view/32471550/2sB34kEzEc",
    uptime: process.uptime(),
  });
});

app.get("/health", (_req, res) => {
  const databaseConnected = mongoose.connection.readyState === 1;
  return res.status(databaseConnected ? 200 : 503).json({
    status: databaseConnected ? "ok" : "unavailable",
    database: databaseConnected ? "connected" : "disconnected",
  });
});

/* ===================== ROUTES ===================== */
registeredRouters(app);

const socketIo = new SocketServer(httpServer, {
  cors: {
    origin: [
      clientUrl,
      "http://localhost:5173",
      "https://eduzone-web.vercel.app",
    ],
    credentials: true,
  },
});
app.set("io", socketIo);

socketIo.use(async (socket, next) => {
  try {
    const cookieHeader = socket.handshake.headers?.cookie || "";
    const cookieToken = cookieHeader
      .split("; ")
      .find((item) => item.startsWith("access_token="))
      ?.split("=")[1];
    const token =
      socket.handshake.auth?.token ||
      (cookieToken ? decodeURIComponent(cookieToken) : null);
    if (!token) return next(new Error("Authentication required."));
    const decoded = verifyAccessToken(token);
    const user = await User.findById(decoded.userId).select(
      "name user_type account_status session_version",
    );
    if (!user) return next(new Error("Account not found."));
    if (["suspended", "disabled"].includes(user.account_status)) {
      return next(new Error("Account access is restricted."));
    }
    if (decoded.sid) {
      const session = await findActiveSessionById(decoded.sid);
      if (!session || session.user_id.toString() !== user._id.toString()) {
        return next(new Error("Session is revoked."));
      }
    }
    socket.user = user;
    return next();
  } catch {
    return next(new Error("Invalid or expired session."));
  }
});

socketIo.on("connection", async (socket) => {
  const userId = socket.user._id.toString();
  socket.join(`user:${userId}`);
  const conversations = await Conversation.find({
    participants: socket.user._id,
  }).select("_id");
  conversations.forEach((item) => socket.join(`conversation:${item._id}`));

  socket.on("conversation:join", async (conversationId) => {
    const allowed = await Conversation.exists({
      _id: conversationId,
      participants: socket.user._id,
    });
    if (allowed) socket.join(`conversation:${conversationId}`);
  });
  socket.on("typing:start", (conversationId) => {
    socket.to(`conversation:${conversationId}`).emit("typing:start", {
      conversationId,
      userId,
      name: socket.user.name,
    });
  });
  socket.on("typing:stop", (conversationId) => {
    socket.to(`conversation:${conversationId}`).emit("typing:stop", {
      conversationId,
      userId,
    });
  });
});

/* ===================== ERROR HANDLER ===================== */
app.use(globalErrorHandler);

/* ===================== DB + SERVER ===================== */
await connectToDatabase(env.dbUrl);

httpServer.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}.`);
});
