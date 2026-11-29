import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { BookOpen, Heart, ShoppingCart, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import {
  addToCart,
  fetchWishlist,
  removeWishlist,
} from "../../../features/marketplace/marketplaceSlice";
import { getUploadUrl } from "../../../utils/constants";
import ImageWithFallback from "../../../components/common/ImageWithFallback";
import Loader from "../../../components/common/Loader";

const Wishlist = () => {
  const dispatch = useDispatch();
  const { wishlist, wishlistStatus, cart } = useSelector((state) => state.marketplace);

  useEffect(() => {
    dispatch(fetchWishlist());
  }, [dispatch]);

  if (wishlistStatus === "loading") return <Loader />;

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-rose-700">Saved for later</p>
        <h1 className="text-3xl font-bold text-slate-950">My wishlist</h1>
        <p className="mt-2 text-slate-600">Keep track of courses you want to learn next.</p>

        {!wishlist.length ? (
          <div className="mt-8 border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
            <Heart className="mx-auto mb-4 text-slate-400" size={42} />
            <h2 className="text-xl font-bold text-slate-950">Nothing saved yet</h2>
            <Link className="mt-6 inline-flex bg-slate-950 px-5 py-3 font-semibold text-white" to="/courses/courses-list">Browse courses</Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {wishlist.map((entry) => {
              const course = entry.courseId;
              if (!course) return null;
              const inCart = cart.some((item) => item._id === course._id);
              return (
                <article key={entry._id} className="border border-slate-200 bg-white shadow-sm">
                  <div className="aspect-video overflow-hidden bg-slate-100">
                    {getUploadUrl(course.image) ? (
                      <ImageWithFallback className="h-full w-full object-cover" src={getUploadUrl(course.image)} alt={course.title} />
                    ) : (
                      <div className="flex h-full items-center justify-center"><BookOpen className="text-slate-400" size={34} /></div>
                    )}
                  </div>
                  <div className="p-5">
                    <Link className="text-lg font-bold text-slate-950 hover:text-emerald-700" to={`/courses/course-details/course/${course._id}`}>{course.title}</Link>
                    <p className="mt-1 text-sm text-slate-600">By {course.courseCreatedBy?.name || "EduZone Instructor"}</p>
                    <p className="mt-4 text-xl font-bold text-slate-950">{Number(course.price) === 0 ? "Free" : `${course.currency || "USD"} ${course.price}`}</p>
                    <div className="mt-5 flex gap-2">
                      <button className="flex flex-1 items-center justify-center gap-2 bg-emerald-700 px-4 py-2.5 font-semibold text-white disabled:opacity-60" type="button" disabled={inCart} onClick={() => { dispatch(addToCart(course)); toast.success("Added to your cart"); }}>
                        <ShoppingCart size={17} /> {inCart ? "In cart" : "Add to cart"}
                      </button>
                      <button className="border border-slate-300 p-2.5 text-slate-700 hover:bg-slate-100" type="button" aria-label={`Remove ${course.title} from wishlist`} onClick={() => dispatch(removeWishlist(course._id))}>
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default Wishlist;
