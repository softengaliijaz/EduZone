import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { BookOpen, ReceiptText } from "lucide-react";
import { fetchOrders } from "../../../features/marketplace/marketplaceSlice";
import Loader from "../../../components/common/Loader";

const Orders = () => {
  const dispatch = useDispatch();
  const { orders, ordersStatus } = useSelector((state) => state.marketplace);

  useEffect(() => {
    dispatch(fetchOrders());
  }, [dispatch]);

  if (ordersStatus === "loading") return <Loader />;

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-amber-700">Purchase history</p>
        <h1 className="text-3xl font-bold text-slate-950">My orders</h1>

        {!orders.length ? (
          <div className="mt-8 border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
            <ReceiptText className="mx-auto mb-4 text-slate-400" size={42} />
            <h2 className="text-xl font-bold text-slate-950">No orders yet</h2>
            <Link className="mt-6 inline-flex bg-slate-950 px-5 py-3 font-semibold text-white" to="/courses/courses-list">Explore courses</Link>
          </div>
        ) : (
          <div className="mt-8 space-y-4">
            {orders.map((order) => (
              <article key={order._id} className="border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
                  <div>
                    <p className="font-bold text-slate-950">Order {order._id.slice(-8).toUpperCase()}</p>
                    <p className="mt-1 text-sm text-slate-500">{new Date(order.createdAt).toLocaleDateString()}</p>
                  </div>
                  <div className="text-right">
                    <span className={`inline-flex px-2.5 py-1 text-xs font-bold uppercase ${order.status === "paid" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>{order.status.replace("_", " ")}</span>
                    <p className="mt-2 font-bold text-slate-950">{Number(order.total) === 0 ? "Free" : `${order.currency} ${order.total}`}</p>
                  </div>
                </div>
                <div className="divide-y divide-slate-100">
                  {order.items.map((item) => (
                    <div className="flex items-center gap-3 py-4" key={item.courseId?._id || item.courseId}>
                      <BookOpen className="text-slate-400" size={20} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-slate-950">{item.title}</p>
                        <p className="text-sm text-slate-500">{item.instructorName}</p>
                      </div>
                      <p className="font-semibold text-slate-700">{Number(item.price) === 0 ? "Free" : `${item.currency} ${item.price}`}</p>
                    </div>
                  ))}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Orders;
