import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { Image, Send, UserRoundSearch } from "lucide-react";
import toast from "react-hot-toast";
import { fetchFeed, publishPost } from "../../features/network/networkSlice";
import NetworkAvatar from "../../components/network/NetworkAvatar";
import NetworkPostCard from "../../components/network/NetworkPostCard";
import Loader from "../../components/common/Loader";

const Feed = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { feed, feedStatus, publishStatus } = useSelector((state) => state.network);
  const [content, setContent] = useState("");
  const [visibility, setVisibility] = useState("public");

  useEffect(() => {
    dispatch(fetchFeed());
  }, [dispatch]);

  const submitPost = async (event) => {
    event.preventDefault();
    if (!content.trim()) return;
    const result = await dispatch(publishPost({ content, visibility }));
    if (publishPost.fulfilled.match(result)) {
      setContent("");
      toast.success("Post published");
    } else {
      toast.error(result.payload?.message || "Post could not be published");
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-6 sm:px-6">
      <div className="mx-auto grid max-w-6xl gap-5 lg:grid-cols-[240px_minmax(0,1fr)_260px]">
        <aside className="hidden h-fit border border-slate-200 bg-white p-5 shadow-sm lg:block">
          <NetworkAvatar user={user} size="lg" />
          <h1 className="mt-4 text-lg font-bold text-slate-950">{user?.name}</h1>
          <p className="mt-1 text-sm leading-6 text-slate-600">{user?.bio}</p>
          <Link className="mt-5 block border-t border-slate-100 pt-4 text-sm font-semibold text-emerald-700" to="/network/profile">
            View professional profile
          </Link>
        </aside>

        <main className="min-w-0 space-y-4">
          <form className="border border-slate-200 bg-white p-4 shadow-sm" onSubmit={submitPost}>
            <div className="flex gap-3">
              <NetworkAvatar user={user} />
              <textarea
                rows={3}
                value={content}
                onChange={(event) => setContent(event.target.value)}
                placeholder="Share knowledge, progress, opportunities, or a course"
                className="min-w-0 flex-1 resize-none rounded-lg border border-slate-300 px-4 py-3"
              />
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
              <div className="flex items-center gap-2">
                <button className="inline-flex items-center gap-2 px-3 py-2 text-sm font-semibold text-slate-600" type="button" title="Media uploads will use the shared upload service">
                  <Image size={17} /> Media
                </button>
                <select className="border border-slate-300 px-3 py-2 text-sm" value={visibility} onChange={(event) => setVisibility(event.target.value)} aria-label="Post audience">
                  <option value="public">Anyone</option>
                  <option value="connections">Connections</option>
                  <option value="private">Only me</option>
                </select>
              </div>
              <button className="inline-flex items-center gap-2 bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-60" type="submit" disabled={!content.trim() || publishStatus === "loading"}>
                <Send size={16} /> {publishStatus === "loading" ? "Publishing" : "Post"}
              </button>
            </div>
          </form>

          {feedStatus === "loading" ? (
            <Loader />
          ) : feed.length ? (
            feed.map((post) => <NetworkPostCard key={post._id} post={post} />)
          ) : (
            <div className="border border-slate-200 bg-white px-6 py-14 text-center shadow-sm">
              <h2 className="text-xl font-bold text-slate-950">Your professional feed starts here</h2>
              <p className="mt-2 text-slate-600">Publish an update or connect with people in the EduZone community.</p>
            </div>
          )}
        </main>

        <aside className="hidden h-fit border border-slate-200 bg-white p-5 shadow-sm lg:block">
          <h2 className="font-bold text-slate-950">Grow your network</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">Find instructors, learners, collaborators, and future teammates.</p>
          <Link className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-emerald-700" to="/network/people">
            <UserRoundSearch size={17} /> Discover people
          </Link>
        </aside>
      </div>
    </div>
  );
};

export default Feed;
