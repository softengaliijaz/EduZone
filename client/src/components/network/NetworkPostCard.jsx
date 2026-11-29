import React, { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { MessageCircle, Send, ThumbsUp } from "lucide-react";
import {
  commentOnPost,
  fetchPostComments,
  reactToPost,
} from "../../features/network/networkSlice";
import NetworkAvatar from "./NetworkAvatar";

const NetworkPostCard = ({ post }) => {
  const dispatch = useDispatch();
  const comments = useSelector(
    (state) => state.network.commentsByPost[post._id] || [],
  );
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [comment, setComment] = useState("");

  const toggleComments = () => {
    const next = !commentsOpen;
    setCommentsOpen(next);
    if (next && !comments.length && post.commentsCount) {
      dispatch(fetchPostComments(post._id));
    }
  };

  const submitComment = async (event) => {
    event.preventDefault();
    if (!comment.trim()) return;
    const result = await dispatch(
      commentOnPost({ postId: post._id, content: comment }),
    );
    if (commentOnPost.fulfilled.match(result)) setComment("");
  };

  return (
    <article className="border border-slate-200 bg-white shadow-sm">
      <div className="flex gap-3 p-5">
        <NetworkAvatar user={post.author} />
        <div className="min-w-0">
          <Link
            className="font-bold text-slate-950 hover:text-emerald-700"
            to={`/network/profile/${post.author?._id}`}
          >
            {post.author?.name || "EduZone member"}
          </Link>
          <p className="text-sm text-slate-500">
            {post.author?.bio || post.author?.user_type}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {new Date(post.createdAt).toLocaleString()} · {post.visibility}
          </p>
        </div>
      </div>

      {post.content && (
        <p className="whitespace-pre-wrap break-words px-5 pb-5 leading-7 text-slate-800">
          {post.content}
        </p>
      )}

      {post.media?.map((item) =>
        item.type === "image" ? (
          <img
            key={item.url}
            className="max-h-[34rem] w-full object-cover"
            src={item.url}
            alt={item.alt || "Post attachment"}
          />
        ) : null,
      )}

      {post.courseRef && (
        <Link
          to={`/courses/course-details/course/${post.courseRef._id}`}
          className="mx-5 mb-5 block border border-slate-200 bg-slate-50 p-4 hover:border-emerald-500"
        >
          <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">
            EduZone course
          </p>
          <p className="mt-1 font-bold text-slate-950">{post.courseRef.title}</p>
        </Link>
      )}

      <div className="flex items-center justify-between border-t border-slate-100 px-5 py-2 text-sm text-slate-500">
        <span>{post.reactions?.total || 0} reactions</span>
        <span>{post.commentsCount || 0} comments</span>
      </div>
      <div className="grid grid-cols-2 border-t border-slate-100 p-1">
        <button
          className={`flex items-center justify-center gap-2 px-3 py-2.5 text-sm font-semibold hover:bg-slate-50 ${post.viewerReaction ? "text-emerald-700" : "text-slate-700"}`}
          type="button"
          onClick={() => dispatch(reactToPost({ postId: post._id, type: "like" }))}
        >
          <ThumbsUp size={17} /> {post.viewerReaction ? "Liked" : "Like"}
        </button>
        <button
          className="flex items-center justify-center gap-2 px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          type="button"
          onClick={toggleComments}
        >
          <MessageCircle size={17} /> Comment
        </button>
      </div>

      {commentsOpen && (
        <div className="border-t border-slate-100 p-5">
          <form className="flex gap-2" onSubmit={submitComment}>
            <input
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              placeholder="Add to the conversation"
              className="min-w-0 flex-1 rounded-full border border-slate-300 px-4 py-2"
            />
            <button
              type="submit"
              className="grid h-10 w-10 place-items-center rounded-full bg-slate-950 text-white"
              aria-label="Post comment"
            >
              <Send size={16} />
            </button>
          </form>
          <div className="mt-4 space-y-3">
            {comments.map((item) => (
              <div className="flex gap-2" key={item._id}>
                <NetworkAvatar user={item.author} />
                <div className="min-w-0 flex-1 rounded-lg bg-slate-100 px-4 py-3">
                  <p className="text-sm font-bold text-slate-950">{item.author?.name}</p>
                  <p className="mt-1 break-words text-sm text-slate-700">{item.content}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </article>
  );
};

export default NetworkPostCard;
