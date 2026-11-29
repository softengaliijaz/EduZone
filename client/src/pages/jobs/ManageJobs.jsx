import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { BriefcaseBusiness, Plus, Users, X } from "lucide-react";
import toast from "react-hot-toast";
import NetworkAvatar from "../../components/network/NetworkAvatar";
import {
  createJob,
  fetchJobApplicants,
  fetchManagedJobs,
  updateApplicationStatus,
} from "../../features/jobs/jobsSlice";

const emptyForm = {
  title: "",
  companyName: "",
  location: "",
  workplaceType: "remote",
  employmentType: "full-time",
  seniorityLevel: "entry",
  description: "",
  skills: "",
  requirements: "",
  salaryMin: "",
  salaryMax: "",
  salaryCurrency: "USD",
  status: "published",
};

const ManageJobs = () => {
  const dispatch = useDispatch();
  const { managedJobs, applicantsByJob } = useSelector((state) => state.jobs);
  const [posting, setPosting] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [selectedJobId, setSelectedJobId] = useState(null);

  useEffect(() => { dispatch(fetchManagedJobs()); }, [dispatch]);
  const applicants = applicantsByJob[selectedJobId] || [];

  const submit = async (event) => {
    event.preventDefault();
    const payload = {
      ...form,
      skills: form.skills.split(",").map((item) => item.trim()).filter(Boolean),
      requirements: form.requirements.split("\n").map((item) => item.trim()).filter(Boolean),
    };
    const result = await dispatch(createJob(payload));
    if (createJob.fulfilled.match(result)) {
      toast.success("Job posted");
      setForm(emptyForm);
      setPosting(false);
    } else toast.error(result.payload?.message || "Job could not be posted");
  };

  const viewApplicants = (jobId) => {
    setSelectedJobId(jobId);
    dispatch(fetchJobApplicants(jobId));
  };

  const changeStatus = async (applicationId, status) => {
    const result = await dispatch(updateApplicationStatus({ applicationId, status }));
    if (updateApplicationStatus.fulfilled.match(result)) toast.success("Applicant status updated");
    else toast.error(result.payload?.message || "Status could not be updated");
  };

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-7 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-col gap-4 border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between"><div><p className="text-xs font-bold uppercase tracking-wide text-emerald-700">Hiring workspace</p><h1 className="mt-1 text-2xl font-bold text-slate-950">Manage jobs and applicants</h1><p className="mt-1 text-sm text-slate-600">Publish opportunities and move candidates through your hiring pipeline.</p></div><button className="inline-flex items-center justify-center gap-2 bg-emerald-700 px-5 py-3 font-bold text-white" type="button" onClick={() => setPosting(true)}><Plus size={18} /> Post a job</button></header>

        <div className="mt-5 overflow-hidden border border-slate-200 bg-white shadow-sm">
          <div className="grid grid-cols-[minmax(0,1fr)_7rem_7rem] border-b border-slate-200 bg-slate-50 px-5 py-3 text-xs font-bold uppercase text-slate-500"><span>Role</span><span>Applicants</span><span>Status</span></div>
          {managedJobs.length ? managedJobs.map((job) => <article className="grid grid-cols-[minmax(0,1fr)_7rem_7rem] items-center border-b border-slate-100 px-5 py-4 last:border-0" key={job._id}><div className="flex min-w-0 items-center gap-3"><div className="grid h-11 w-11 flex-none place-items-center bg-emerald-50 text-emerald-800"><BriefcaseBusiness size={20} /></div><div className="min-w-0"><h2 className="truncate font-bold text-slate-950">{job.title}</h2><p className="mt-1 truncate text-sm text-slate-500">{job.companyName} · {job.location || job.workplaceType}</p></div></div><button className="inline-flex items-center gap-1 text-sm font-bold text-emerald-700" type="button" onClick={() => viewApplicants(job._id)}><Users size={16} /> {job.applicantsCount || 0}</button><span className={`w-fit px-2 py-1 text-xs font-bold capitalize ${job.status === "published" ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-700"}`}>{job.status}</span></article>) : <div className="p-12 text-center text-slate-500">No jobs posted yet.</div>}
        </div>
      </div>

      {posting && <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/55 p-4"><form className="max-h-[92vh] w-full max-w-3xl overflow-y-auto bg-white p-6 shadow-xl" onSubmit={submit}><div className="flex items-start justify-between"><div><p className="text-xs font-bold uppercase text-emerald-700">New opportunity</p><h2 className="mt-1 text-xl font-bold text-slate-950">Post a job</h2></div><button className="grid h-9 w-9 place-items-center text-slate-500" type="button" onClick={() => setPosting(false)} title="Close"><X size={19} /></button></div><div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-semibold">Job title<input className="mt-2 w-full border border-slate-300 px-3 py-2.5 font-normal" required value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></label>
        <label className="text-sm font-semibold">Company<input className="mt-2 w-full border border-slate-300 px-3 py-2.5 font-normal" required value={form.companyName} onChange={(event) => setForm({ ...form, companyName: event.target.value })} /></label>
        <label className="text-sm font-semibold">Location<input className="mt-2 w-full border border-slate-300 px-3 py-2.5 font-normal" value={form.location} onChange={(event) => setForm({ ...form, location: event.target.value })} /></label>
        <label className="text-sm font-semibold">Workplace<select className="mt-2 w-full border border-slate-300 px-3 py-2.5 font-normal" value={form.workplaceType} onChange={(event) => setForm({ ...form, workplaceType: event.target.value })}><option value="remote">Remote</option><option value="hybrid">Hybrid</option><option value="on-site">On-site</option></select></label>
        <label className="text-sm font-semibold">Employment type<select className="mt-2 w-full border border-slate-300 px-3 py-2.5 font-normal" value={form.employmentType} onChange={(event) => setForm({ ...form, employmentType: event.target.value })}><option value="full-time">Full-time</option><option value="part-time">Part-time</option><option value="contract">Contract</option><option value="internship">Internship</option><option value="temporary">Temporary</option><option value="volunteer">Volunteer</option></select></label>
        <label className="text-sm font-semibold">Seniority<select className="mt-2 w-full border border-slate-300 px-3 py-2.5 font-normal" value={form.seniorityLevel} onChange={(event) => setForm({ ...form, seniorityLevel: event.target.value })}><option value="internship">Internship</option><option value="entry">Entry</option><option value="associate">Associate</option><option value="mid-senior">Mid-senior</option><option value="director">Director</option><option value="executive">Executive</option></select></label>
        <label className="text-sm font-semibold sm:col-span-2">Description<textarea className="mt-2 w-full border border-slate-300 px-3 py-2.5 font-normal" required rows={7} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
        <label className="text-sm font-semibold sm:col-span-2">Requirements, one per line<textarea className="mt-2 w-full border border-slate-300 px-3 py-2.5 font-normal" rows={4} value={form.requirements} onChange={(event) => setForm({ ...form, requirements: event.target.value })} /></label>
        <label className="text-sm font-semibold sm:col-span-2">Skills, separated by commas<input className="mt-2 w-full border border-slate-300 px-3 py-2.5 font-normal" value={form.skills} onChange={(event) => setForm({ ...form, skills: event.target.value })} /></label>
        <label className="text-sm font-semibold">Minimum salary<input className="mt-2 w-full border border-slate-300 px-3 py-2.5 font-normal" min="0" type="number" value={form.salaryMin} onChange={(event) => setForm({ ...form, salaryMin: event.target.value })} /></label>
        <label className="text-sm font-semibold">Maximum salary<input className="mt-2 w-full border border-slate-300 px-3 py-2.5 font-normal" min="0" type="number" value={form.salaryMax} onChange={(event) => setForm({ ...form, salaryMax: event.target.value })} /></label>
      </div><button className="mt-6 inline-flex items-center gap-2 bg-emerald-700 px-5 py-3 font-bold text-white" type="submit"><Plus size={17} /> Publish job</button></form></div>}

      {selectedJobId && <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/45"><aside className="h-full w-full max-w-2xl overflow-y-auto bg-white p-6 shadow-xl"><div className="flex items-start justify-between"><div><p className="text-xs font-bold uppercase text-emerald-700">Hiring pipeline</p><h2 className="mt-1 text-xl font-bold text-slate-950">Applicants</h2></div><button className="grid h-9 w-9 place-items-center text-slate-500" type="button" onClick={() => setSelectedJobId(null)} title="Close"><X size={19} /></button></div><div className="mt-5 space-y-3">{applicants.length ? applicants.map((item) => <article className="border border-slate-200 p-4" key={item._id}><div className="flex items-start gap-3"><NetworkAvatar user={item.applicantId} /><div className="min-w-0 flex-1"><h3 className="font-bold text-slate-950">{item.applicantId?.name}</h3><p className="text-sm text-slate-500">{item.profileSnapshot?.headline || item.applicantId?.bio || item.applicantId?.email}</p><div className="mt-2 flex flex-wrap gap-1">{item.profileSnapshot?.skills?.slice(0, 6).map((skill) => <span className="bg-slate-100 px-2 py-1 text-xs text-slate-600" key={skill}>{skill}</span>)}</div></div><select className="border border-slate-300 px-2 py-2 text-xs font-bold capitalize" value={item.status} disabled={["withdrawn"].includes(item.status)} onChange={(event) => changeStatus(item._id, event.target.value)}><option value="submitted" disabled>Submitted</option><option value="reviewing">Reviewing</option><option value="shortlisted">Shortlisted</option><option value="interview">Interview</option><option value="offer">Offer</option><option value="rejected">Rejected</option><option value="withdrawn" disabled>Withdrawn</option></select></div>{item.coverLetter && <p className="mt-4 whitespace-pre-wrap border-t border-slate-100 pt-3 text-sm leading-6 text-slate-700">{item.coverLetter}</p>}{item.resumeUrl && <a className="mt-3 inline-block text-sm font-bold text-emerald-700" href={item.resumeUrl} target="_blank" rel="noreferrer">View resume</a>}</article>) : <div className="p-10 text-center text-slate-500">No applications for this job yet.</div>}</div></aside></div>}
    </div>
  );
};

export default ManageJobs;
