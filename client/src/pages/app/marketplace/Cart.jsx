import React from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, BookOpen, LockKeyhole, ShoppingCart, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import {
  checkoutCart,
  removeFromCart,
} from "../../../features/marketplace/marketplaceSlice";
import { getUploadUrl } from "../../../utils/constants";
import ImageWithFallback from "../../../components/common/ImageWithFallback";

const formatPrice = (value, currency = "USD") =>
  Number(value) === 0
    ? "Free"
    : new Intl.NumberFormat("en-US", {
        style: "currency",
        currency,
        maximumFractionDigits: 2,
      }).format(value);

const Cart = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { cart, checkoutStatus } = useSelector((state) => state.marketplace);
  const { user } = useSelector((state) => state.auth);
  const total = cart.reduce((sum, item) => sum + (Number(item.price) || 0), 0);
  const currency = cart[0]?.currency || "USD";

  const handleCheckout = async () => {
    if (!user) {
      toast.error("Sign in with a student account to continue.");
      navigate("/login", { state: { from: "/cart" } });
      return;
    }
    if (user.user_type !== "student") {
      toast.error("Course purchases are available to student accounts.");
      return;
    }

    const result = await dispatch(checkoutCart(cart.map((item) => item._id)));
    if (checkoutCart.fulfilled.match(result)) {
      if (result.payload?.paymentRequired) {
        toast("Your order is ready. Online payments are the next integration.");
        navigate("/user/orders");
      } else {
        toast.success("Checkout complete. Your courses are ready.");
        navigate("/user/learning-room");
      }
    } else {
      toast.error(result.payload?.message || "Checkout could not be completed.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-emerald-700">
              EduZone marketplace
            </p>
            <h1 className="text-3xl font-bold text-slate-950">Shopping cart</h1>
            <p className="mt-2 text-slate-600">
              {cart.length} course{cart.length === 1 ? "" : "s"} selected
            </p>
          </div>
          <Link className="text-sm font-semibold text-emerald-700 hover:text-emerald-800" to="/courses/courses-list">
            Keep browsing
          </Link>
        </div>

        {!cart.length ? (
          <div className="border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
            <ShoppingCart className="mx-auto mb-4 text-slate-400" size={42} />
            <h2 className="text-xl font-bold text-slate-950">Your cart is empty</h2>
            <p className="mx-auto mt-2 max-w-md text-slate-600">
              Explore EduZone courses and add the ones that fit your next learning goal.
            </p>
            <Link className="mt-6 inline-flex items-center gap-2 bg-slate-950 px-5 py-3 font-semibold text-white" to="/courses/courses-list">
              Explore courses <ArrowRight size={17} />
            </Link>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
            <div className="space-y-3">
              {cart.map((course) => (
                <article key={course._id} className="grid gap-4 border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-[180px_minmax(0,1fr)_auto]">
                  <div className="aspect-video overflow-hidden bg-slate-100">
                    {getUploadUrl(course.image) ? (
                      <ImageWithFallback className="h-full w-full object-cover" src={getUploadUrl(course.image)} alt={course.title} />
                    ) : (
                      <div className="flex h-full items-center justify-center"><BookOpen className="text-slate-400" /></div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <Link className="font-bold text-slate-950 hover:text-emerald-700" to={`/courses/course-details/course/${course._id}`}>
                      {course.title}
                    </Link>
                    <p className="mt-1 text-sm text-slate-600">By {course.instructorName}</p>
                    {course.subtitle && <p className="mt-3 line-clamp-2 text-sm text-slate-600">{course.subtitle}</p>}
                    <button className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-rose-700" type="button" onClick={() => dispatch(removeFromCart(course._id))}>
                      <Trash2 size={15} /> Remove
                    </button>
                  </div>
                  <p className="font-bold text-slate-950">{formatPrice(course.price, course.currency)}</p>
                </article>
              ))}
            </div>

            <aside className="h-fit border border-slate-200 bg-white p-6 shadow-sm lg:sticky lg:top-24">
              <p className="text-sm font-medium text-slate-600">Total</p>
              <p className="mt-1 text-3xl font-bold text-slate-950">{formatPrice(total, currency)}</p>
              <button className="mt-6 flex w-full items-center justify-center gap-2 bg-emerald-700 px-5 py-3 font-bold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60" type="button" onClick={handleCheckout} disabled={checkoutStatus === "loading"}>
                {checkoutStatus === "loading" ? "Creating order..." : "Continue to checkout"}
                {checkoutStatus !== "loading" && <ArrowRight size={18} />}
              </button>
              <p className="mt-4 flex items-center justify-center gap-2 text-xs text-slate-500"><LockKeyhole size={14} /> Secure EduZone checkout</p>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
};

export default Cart;
