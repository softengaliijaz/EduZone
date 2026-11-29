import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axiosInstance from "../../services/axios";

const CART_STORAGE_KEY = "eduzone_cart";

const readCart = () => {
  try {
    const value = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
};

const persistCart = (cart) => {
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
};

const rejectApiError = (error, rejectWithValue) =>
  rejectWithValue({
    message:
      error.response?.data?.message ||
      error.response?.data?.error ||
      error.message ||
      "Something went wrong.",
    statusCode: error.response?.status,
  });

export const fetchWishlist = createAsyncThunk(
  "marketplace/fetchWishlist",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get("/api/marketplace/wishlist");
      return data?.data || [];
    } catch (error) {
      return rejectApiError(error, rejectWithValue);
    }
  },
);

export const addWishlist = createAsyncThunk(
  "marketplace/addWishlist",
  async (courseId, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.post("/api/marketplace/wishlist", {
        courseId,
      });
      return data?.data;
    } catch (error) {
      return rejectApiError(error, rejectWithValue);
    }
  },
);

export const removeWishlist = createAsyncThunk(
  "marketplace/removeWishlist",
  async (courseId, { rejectWithValue }) => {
    try {
      await axiosInstance.delete(`/api/marketplace/wishlist/${courseId}`);
      return courseId;
    } catch (error) {
      return rejectApiError(error, rejectWithValue);
    }
  },
);

export const fetchOrders = createAsyncThunk(
  "marketplace/fetchOrders",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get("/api/marketplace/orders");
      return data?.data || [];
    } catch (error) {
      return rejectApiError(error, rejectWithValue);
    }
  },
);

export const checkoutCart = createAsyncThunk(
  "marketplace/checkoutCart",
  async (courseIds, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.post("/api/marketplace/checkout", {
        courseIds,
      });
      return data;
    } catch (error) {
      return rejectApiError(error, rejectWithValue);
    }
  },
);

const marketplaceSlice = createSlice({
  name: "marketplace",
  initialState: {
    cart: readCart(),
    wishlist: [],
    orders: [],
    wishlistStatus: "idle",
    checkoutStatus: "idle",
    ordersStatus: "idle",
    error: null,
  },
  reducers: {
    addToCart: (state, action) => {
      const course = action.payload;
      if (!course?._id || state.cart.some((item) => item._id === course._id)) return;

      state.cart.push({
        _id: course._id,
        title: course.title,
        subtitle: course.subtitle || "",
        image: course.imageUrl || course.image || null,
        price: Number(course.price) || 0,
        originalPrice: Number(course.originalPrice) || 0,
        currency: course.currency || "USD",
        instructorName: course.courseCreatedBy?.name || "EduZone Instructor",
      });
      persistCart(state.cart);
    },
    removeFromCart: (state, action) => {
      state.cart = state.cart.filter((item) => item._id !== action.payload);
      persistCart(state.cart);
    },
    clearCart: (state) => {
      state.cart = [];
      persistCart(state.cart);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchWishlist.pending, (state) => {
        state.wishlistStatus = "loading";
      })
      .addCase(fetchWishlist.fulfilled, (state, action) => {
        state.wishlistStatus = "succeeded";
        state.wishlist = action.payload;
      })
      .addCase(fetchWishlist.rejected, (state, action) => {
        state.wishlistStatus = "failed";
        state.error = action.payload?.message;
      })
      .addCase(addWishlist.fulfilled, (state, action) => {
        if (!action.payload) return;
        const courseId = action.payload.courseId?._id || action.payload.courseId;
        if (
          !state.wishlist.some(
            (entry) => (entry.courseId?._id || entry.courseId) === courseId,
          )
        ) {
          state.wishlist.unshift(action.payload);
        }
      })
      .addCase(removeWishlist.fulfilled, (state, action) => {
        state.wishlist = state.wishlist.filter(
          (entry) => (entry.courseId?._id || entry.courseId) !== action.payload,
        );
      })
      .addCase(checkoutCart.pending, (state) => {
        state.checkoutStatus = "loading";
        state.error = null;
      })
      .addCase(checkoutCart.fulfilled, (state, action) => {
        state.checkoutStatus = "succeeded";
        if (!action.payload?.paymentRequired) {
          state.cart = [];
          persistCart(state.cart);
        }
      })
      .addCase(checkoutCart.rejected, (state, action) => {
        state.checkoutStatus = "failed";
        state.error = action.payload?.message;
      })
      .addCase(fetchOrders.pending, (state) => {
        state.ordersStatus = "loading";
      })
      .addCase(fetchOrders.fulfilled, (state, action) => {
        state.ordersStatus = "succeeded";
        state.orders = action.payload;
      })
      .addCase(fetchOrders.rejected, (state, action) => {
        state.ordersStatus = "failed";
        state.error = action.payload?.message;
      });
  },
});

export const { addToCart, removeFromCart, clearCart } = marketplaceSlice.actions;
export default marketplaceSlice.reducer;
