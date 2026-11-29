import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import { BriefcaseBusiness, MapPin, MessageSquare, Pencil, Save } from "lucide-react";
import toast from "react-hot-toast";
import {
  fetchMyProfessionalProfile,
  fetchProfessionalProfile,
  fetchProfilePosts,
  saveProfessionalProfile,
} from "../../features/network/networkSlice";
import NetworkAvatar from "../../components/network/NetworkAvatar";
import NetworkPostCard from "../../components/network/NetworkPostCard";
import Loader from "../../components/common/Loader";
import { startConversation } from "../../features/messaging/messagingSlice";

const emptyForm = {
  headline: "",
  about: "",
  location: "",
  industry: "",
  website: "",
  skills: "",
  languages: "",
  openToWork: false,
  providingServices: false,
  visibility: "public",
};

const Profile = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { userId } = useParams();
  const { user } = useSelector((state) => state.auth);
  const { myProfile, viewedProfile, profilePosts, profileStatus } = useSelector(
    (state) => state.network,
  );
  const isOwn = !userId || userId === user?._id;
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    if (isOwn) {
      dispatch(fetchMyProfessionalProfile());
      if (user?._id) dispatch(fetchProfilePosts(user._id));
    }
    else {
      dispatch(fetchProfessionalProfile(userId));
      dispatch(fetchProfilePosts(userId));
    }
  }, [dispatch, isOwn, user?._id, userId]);

  useEffect(() => {
    if (!isOwn || !myProfile) return;
    setForm({
      headline: myProfile.headline || "",
      about: myProfile.about || "",
      location: myProfile.location || "",
      industry: myProfile.industry || "",
      website: myProfile.website || "",
      skills: (myProfile.skills || []).join(", "),
      languages: (myProfile.languages || []).join(", "),
      openToWork: Boolean(myProfile.openToWork),
      providingServices: Boolean(myProfile.providingServices),
      visibility: myProfile.visibility || "public",
    });
  }, [isOwn, myProfile]);

  const display = useMemo(() => {
    if (isOwn) return { user, profile: myProfile };
    return viewedProfile || { user: null, profile: null };
  }, [isOwn, myProfile, user, viewedProfile]);

  const save = async (event) => {
    event.preventDefault();
    const result = await dispatch(
      saveProfessionalProfile({
        ...form,
        skills: form.skills.split(",").map((item) => item.trim()).filter(Boolean),
        languages: form.languages.split(",").map((item) => item.trim()).filter(Boolean),
      }),
    );
    if (saveProfessionalProfile.fulfilled.match(result)) {
      setEditing(false);
      toast.success("Professional profile saved");
    } else toast.error(result.payload?.message || "Profile could not be saved");
  };

  const messageMember = async () => {
    const result = await dispatch(startConversation(userId));
    if (startConversation.fulfilled.match(result)) navigate(`/messages/${result.payload._id}`);
    else toast.error(result.payload?.message || "Connect with this member before messaging");
  };

  if (profileStatus === "loading") return <Loader />;

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-5xl space-y-5">
        <section className="overflow-hidden border border-slate-200 bg-white shadow-sm">
          <div className="h-36 bg-[linear-gradient(120deg,#163b49,#2d6a67,#d6a667)]" />
          <div className="relative px-6 pb-6">
            <div className="-mt-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex items-end gap-4">
                <div className="rounded-full border-4 border-white"><NetworkAvatar user={display.user} size="lg" /></div>
                <div className="pb-1"><h1 className="text-2xl font-bold text-slate-950">{display.user?.name}</h1><p className="text-slate-600">{display.profile?.headline || display.user?.bio || "EduZone professional"}</p></div>
              </div>
              {isOwn ? <button className="inline-flex items-center justify-center gap-2 border border-slate-300 px-4 py-2 text-sm font-bold text-slate-800" type="button" onClick={() => setEditing((value) => !value)}><Pencil size={16} /> {editing ? "Cancel" : "Edit profile"}</button> : <button className="inline-flex items-center justify-center gap-2 bg-emerald-700 px-4 py-2 text-sm font-bold text-white" type="button" onClick={messageMember}><MessageSquare size={16} /> Message</button>}
            </div>
            <div className="mt-4 flex flex-wrap gap-4 text-sm text-slate-600">
              {display.profile?.location && <span className="inline-flex items-center gap-1"><MapPin size={15} /> {display.profile.location}</span>}
              {display.profile?.industry && <span className="inline-flex items-center gap-1"><BriefcaseBusiness size={15} /> {display.profile.industry}</span>}
              {display.profile?.openToWork && <span className="bg-emerald-100 px-2 py-1 font-bold text-emerald-800">Open to work</span>}
            </div>
          </div>
        </section>

        {editing && isOwn && (
          <form className="border border-slate-200 bg-white p-6 shadow-sm" onSubmit={save}>
            <h2 className="text-lg font-bold text-slate-950">Edit professional profile</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-semibold text-slate-800 sm:col-span-2">Headline<input className="mt-2 w-full border border-slate-300 px-4 py-3 font-normal" value={form.headline} onChange={(event) => setForm({ ...form, headline: event.target.value })} maxLength={220} /></label>
              <label className="text-sm font-semibold text-slate-800">Location<input className="mt-2 w-full border border-slate-300 px-4 py-3 font-normal" value={form.location} onChange={(event) => setForm({ ...form, location: event.target.value })} /></label>
              <label className="text-sm font-semibold text-slate-800">Industry<input className="mt-2 w-full border border-slate-300 px-4 py-3 font-normal" value={form.industry} onChange={(event) => setForm({ ...form, industry: event.target.value })} /></label>
              <label className="text-sm font-semibold text-slate-800 sm:col-span-2">About<textarea className="mt-2 w-full border border-slate-300 px-4 py-3 font-normal" rows={5} value={form.about} onChange={(event) => setForm({ ...form, about: event.target.value })} /></label>
              <label className="text-sm font-semibold text-slate-800 sm:col-span-2">Skills, separated by commas<input className="mt-2 w-full border border-slate-300 px-4 py-3 font-normal" value={form.skills} onChange={(event) => setForm({ ...form, skills: event.target.value })} /></label>
              <label className="text-sm font-semibold text-slate-800">Website<input className="mt-2 w-full border border-slate-300 px-4 py-3 font-normal" value={form.website} onChange={(event) => setForm({ ...form, website: event.target.value })} /></label>
              <label className="text-sm font-semibold text-slate-800">Languages<input className="mt-2 w-full border border-slate-300 px-4 py-3 font-normal" value={form.languages} onChange={(event) => setForm({ ...form, languages: event.target.value })} /></label>
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-800"><input type="checkbox" checked={form.openToWork} onChange={(event) => setForm({ ...form, openToWork: event.target.checked })} /> Open to work</label>
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-800"><input type="checkbox" checked={form.providingServices} onChange={(event) => setForm({ ...form, providingServices: event.target.checked })} /> Providing services</label>
            </div>
            <button className="mt-6 inline-flex items-center gap-2 bg-emerald-700 px-5 py-3 font-bold text-white" type="submit"><Save size={17} /> Save profile</button>
          </form>
        )}

        <section className="border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-950">About</h2>
          <p className="mt-3 whitespace-pre-wrap leading-7 text-slate-700">{display.profile?.about || "This member has not added an introduction yet."}</p>
          {!!display.profile?.skills?.length && <div className="mt-5 flex flex-wrap gap-2">{display.profile.skills.map((skill) => <span className="bg-slate-100 px-3 py-1.5 text-sm font-semibold text-slate-700" key={skill}>{skill}</span>)}</div>}
        </section>

        {profilePosts.map((post) => <NetworkPostCard key={post._id} post={post} />)}
      </div>
    </div>
  );
};

export default Profile;
