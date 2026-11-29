import express from "express";
import { authorizeRoles, checkAuth } from "../middlewares/auth_middleware.js";
import {
  addToWishlist,
  createCheckout,
  getMyOrders,
  getWishlist,
  removeFromWishlist,
} from "../controllers/marketplace.controller.js";

const router = express.Router();

router.use(checkAuth, authorizeRoles("student"));

router.get("/wishlist", getWishlist);
router.post("/wishlist", addToWishlist);
router.delete("/wishlist/:courseId", removeFromWishlist);
router.get("/orders", getMyOrders);
router.post("/checkout", createCheckout);

export default router;
