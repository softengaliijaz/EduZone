import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation } from "react-router-dom";
import { Bookmark, BriefcaseBusiness, MapPin, Search, Send, X } from "lucide-react";
import toast from "react-hot-toast";
import {
  applyToJob,
  fetchJobs,
  fetchMyApplications,
  fetchSavedJobs,
  toggleSavedJob,
  withdrawApplication,
} from "../../features/jobs/jobsSlice";

const statusStyle = {
  submitted: "bg-blue-100 text-blue-800",
  reviewing: "bg-amber-100 text-amber-800",
  shortlisted: "bg-emerald-100 text-emerald-800",
  interview: "bg-violet-100 text-violet-800",
  offer: "bg-green-100 text-green-800",
  rejected: "bg-rose-100 text-rose-800",
  withdrawn: "bg-slate-200 text-slate-700",
};

const Jobs = () => {
  const dispatch = useDispatch();
  const location = useLocation();
  const { jobs, savedJobs, myApplications, status, actionStatus } = useSelector((state) => state.jobs);
  const { user } = useSelector((state) => state.auth);
  const [tab, setTab] = useState("discover");
  const [selectedId, setSelectedId] = useState(null);
  const [filters, setFilters] = useState({ search: "", location: "", workplaceType: "" });
  const [application, setApplication] = useState(null);
  const [form, setForm] = useState({ contactEmail: user?.email || "", contactPhone: "", resumeUrl: "", coverLetter: "" });

  useEffect(() => { dispatch(fetchJobs()); }, [dispatch]);
  useEffect(() => {
    if (location.pathname.endsWith("/applications")) setTab("applications");
  }, [location.pathname]);
  useEffect(() => {
    if (tab === "saved") dispatch(fetchSavedJobs());
    if (tab === "applications") dispatch(fetchMyApplications());
  }, [dispatch, tab]);

  const source = tab === "saved" ? savedJobs : jobs;
  const selected = useMemo(
    () => source.find((job) => job._id === selectedId) || source[0],
    [source, selectedId],
  );
  const search = (event) => {
    event.preventDefault();
    dispatch(fetchJobs(Object.fromEntries(Object.entries(filters).filter(([, value]) => value))));
  };
  const save = async (jobId) => {
    const result = await dispatch(toggleSavedJob(jobId));
    if (toggleSavedJob.fulfilled.match(result)) toast.success(result.payload.isSaved ? "Job saved" : "Job removed");
    else toast.error(result.payload?.message || "Saved jobs could not be updated");
  };
  const submitApplication = async (event) => {
    event.preventDefault();
    const result = await dispatch(applyToJob({ jobId: application._id, application: form }));
    if (applyToJob.fulfilled.match(result)) {
      toast.success("Application submitted");
      setApplication(null);
    } else toast.error(result.payload?.message || "Application could not be submitted");
  };

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-7 sm:px-6">
      <div className="mx-auto max-w-7xl">
        <header className="border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">Career marketplace</p>
          <div className="mt-1 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between"><div><h1 className="text-2xl font-bold text-slate-950">Find your next opportunity</h1><p className="mt-1 text-sm text-slate-600">Match your EduZone skills and learning history with professional roles.</p></div><form className="grid gap-2 sm:grid-cols-[1fr_1fr_9rem_3rem]" onSubmit={search}><label className="relative"><Search className="absolute left-3 top-3 text-slate-400" size={16} /><input className="h-11 w-full border border-slate-300 pl-9 pr-3 text-sm" placeholder="Title, company, skill" value={filters.search} onChange={(event) => setFilters({ ...filters, search: event.target.value })} /></label><input className="h-11 border border-slate-300 px-3 text-sm" placeholder="Location" value={filters.location} onChange={(event) => setFilters({ ...filters, location: event.target.value })} /><select className="h-11 border border-slate-300 px-3 text-sm" value={filters.workplaceType} onChange={(event) => setFilters({ ...filters, workplaceType: event.target.value })}><option value="">Any workplace</option><option value="remote">Remote</option><option value="hybrid">Hybrid</option><option value="on-site">On-site</option></select><button className="grid h-11 place-items-center bg-slate-950 text-white" title="Search jobs" type="submit"><Search size={18} /></button></form></div>
        </header>

        <nav className="mt-5 flex border-b border-slate-300" aria-label="Job views">{[["discover", "Discover"], ["saved", "Saved"], ["applications", "My applications"]].map(([value, label]) => <button className={`px-5 py-3 text-sm font-bold ${tab === value ? "border-b-2 border-emerald-700 text-emerald-800" : "text-slate-600"}`} type="button" key={value} onClick={() => setTab(value)}>{label}</button>)}</nav>

        {tab === "applications" ? (
          <div className="mt-5 space-y-3">{myApplications.length ? myApplications.map((item) => <article className="flex flex-col gap-4 border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center" key={item._id}><div className="grid h-12 w-12 place-items-center bg-emerald-50 text-emerald-800"><BriefcaseBusiness size={22} /></div><div className="min-w-0 flex-1"><h2 className="font-bold text-slate-950">{item.jobId?.title || "Unavailable job"}</h2><p className="mt-1 text-sm text-slate-600">{item.jobId?.companyName} {item.jobId?.location ? `· ${item.jobId.location}` : ""}</p><p className="mt-1 text-xs text-slate-400">Applied {new Date(item.createdAt).toLocaleDateString()}</p></div><span className={`self-start px-3 py-1 text-xs font-bold capitalize ${statusStyle[item.status]}`}>{item.status}</span>{!["offer", "rejected", "withdrawn"].includes(item.status) && <button className="text-sm font-bold text-rose-700" type="button" onClick={async () => { const result = await dispatch(withdrawApplication(item._id)); if (withdrawApplication.fulfilled.match(result)) toast.success("Application withdrawn"); }}>Withdraw</button>}</article>) : <div className="border border-slate-200 bg-white p-12 text-center text-slate-500">You have not submitted any applications yet.</div>}</div>
        ) : (
          <div className="mt-5 grid min-h-[34rem] gap-4 lg:grid-cols-[23rem_minmax(0,1fr)]">
            <div className="space-y-3">{status === "loading" && !source.length ? <p className="p-5 text-slate-500">Loading opportunities...</p> : source.map((job) => <button className={`w-full border bg-white p-4 text-left shadow-sm hover:border-emerald-600 ${selected?._id === job._id ? "border-emerald-700" : "border-slate-200"}`} type="button" key={job._id} onClick={() => setSelectedId(job._id)}><div className="flex gap-3"><div className="grid h-11 w-11 flex-none place-items-center bg-slate-100 font-bold text-emerald-800">{job.companyName?.slice(0, 1)}</div><div className="min-w-0"><h2 className="truncate font-bold text-slate-950">{job.title}</h2><p className="mt-1 truncate text-sm text-slate-600">{job.companyName}</p><p className="mt-1 flex items-center gap-1 text-xs text-slate-500"><MapPin size={13} /> {job.location || "Location flexible"} · {job.workplaceType}</p></div></div><p className="mt-3 text-xs text-slate-400">{job.applicantsCount || 0} applicants · {new Date(job.createdAt).toLocaleDateString()}</p></button>)}</div>
            {selected ? <article className="border border-slate-200 bg-white p-6 shadow-sm lg:sticky lg:top-24 lg:self-start"><div className="flex items-start justify-between gap-4"><div><p className="text-sm font-bold text-emerald-700">{selected.companyName}</p><h2 className="mt-1 text-2xl font-bold text-slate-950">{selected.title}</h2><p className="mt-2 text-sm text-slate-600">{selected.location || "Location flexible"} · {selected.workplaceType} · {selected.employmentType}</p></div><button className={`grid h-10 w-10 place-items-center border ${selected.isSaved ? "border-emerald-700 bg-emerald-50 text-emerald-800" : "border-slate-300 text-slate-600"}`} title={selected.isSaved ? "Remove saved job" : "Save job"} type="button" onClick={() => save(selected._id)}><Bookmark size={18} fill={selected.isSaved ? "currentColor" : "none"} /></button></div><div className="mt-5 flex flex-wrap gap-2">{selected.skills?.map((skill) => <span className="bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700" key={skill}>{skill}</span>)}</div><div className="mt-6 whitespace-pre-wrap text-sm leading-7 text-slate-700">{selected.description}</div>{selected.requirements?.length > 0 && <div className="mt-6"><h3 className="font-bold text-slate-950">Requirements</h3><ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-700">{selected.requirements.map((item) => <li key={item}>{item}</li>)}</ul></div>}<div className="mt-7 border-t border-slate-200 pt-5">{selected.applicationStatus ? <span className={`inline-flex px-4 py-2 text-sm font-bold capitalize ${statusStyle[selected.applicationStatus]}`}>Application {selected.applicationStatus}</span> : selected.applicationMethod === "external" ? <a className="inline-flex items-center gap-2 bg-emerald-700 px-5 py-3 font-bold text-white" href={selected.externalApplyUrl} target="_blank" rel="noreferrer">Apply externally <Send size={16} /></a> : <button className="inline-flex items-center gap-2 bg-emerald-700 px-5 py-3 font-bold text-white" type="button" onClick={() => setApplication(selected)}>Apply on EduZone <Send size={16} /></button>}</div></article> : <div className="grid place-items-center border border-slate-200 bg-white text-slate-500">No jobs match this view.</div>}
          </div>
        )}
      </div>

      {application && <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/55 p-4"><form className="max-h-[90vh] w-full max-w-xl overflow-y-auto bg-white p-6 shadow-xl" onSubmit={submitApplication}><div className="flex items-start justify-between"><div><p className="text-xs font-bold uppercase text-emerald-700">Apply to {application.companyName}</p><h2 className="mt-1 text-xl font-bold text-slate-950">{application.title}</h2></div><button className="grid h-9 w-9 place-items-center text-slate-500" type="button" onClick={() => setApplication(null)} title="Close"><X size={19} /></button></div><div className="mt-5 grid gap-4 sm:grid-cols-2"><label className="text-sm font-semibold text-slate-800">Email<input className="mt-2 w-full border border-slate-300 px-3 py-2.5 font-normal" required type="email" value={form.contactEmail} onChange={(event) => setForm({ ...form, contactEmail: event.target.value })} /></label><label className="text-sm font-semibold text-slate-800">Phone<input className="mt-2 w-full border border-slate-300 px-3 py-2.5 font-normal" value={form.contactPhone} onChange={(event) => setForm({ ...form, contactPhone: event.target.value })} /></label><label className="text-sm font-semibold text-slate-800 sm:col-span-2">Resume URL<input className="mt-2 w-full border border-slate-300 px-3 py-2.5 font-normal" type="url" placeholder="https://..." value={form.resumeUrl} onChange={(event) => setForm({ ...form, resumeUrl: event.target.value })} /></label><label className="text-sm font-semibold text-slate-800 sm:col-span-2">Cover letter<textarea className="mt-2 w-full border border-slate-300 px-3 py-2.5 font-normal" rows={7} value={form.coverLetter} onChange={(event) => setForm({ ...form, coverLetter: event.target.value })} /></label></div><button className="mt-6 inline-flex items-center gap-2 bg-emerald-700 px-5 py-3 font-bold text-white disabled:bg-slate-400" type="submit" disabled={actionStatus === "loading"}><Send size={17} /> {actionStatus === "loading" ? "Submitting..." : "Submit application"}</button></form></div>}
    </div>
  );
};

export default Jobs;
