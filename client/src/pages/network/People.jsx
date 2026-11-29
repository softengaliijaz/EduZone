import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { Check, Search, UserPlus, Users, X } from "lucide-react";
import toast from "react-hot-toast";
import {
  answerConnection,
  fetchConnections,
  fetchPeople,
  requestConnection,
} from "../../features/network/networkSlice";
import NetworkAvatar from "../../components/network/NetworkAvatar";

const People = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { people, connections, peopleStatus } = useSelector((state) => state.network);
  const [search, setSearch] = useState("");
  const [view, setView] = useState("discover");

  useEffect(() => {
    dispatch(fetchPeople());
    dispatch(fetchConnections());
  }, [dispatch]);

  const submitSearch = (event) => {
    event.preventDefault();
    dispatch(fetchPeople(search));
  };

  const connect = async (userId) => {
    const result = await dispatch(requestConnection(userId));
    if (requestConnection.fulfilled.match(result)) toast.success("Connection request sent");
    else toast.error(result.payload?.message || "Request could not be sent");
  };

  const respond = async (connectionId, action) => {
    const result = await dispatch(answerConnection({ connectionId, action }));
    if (answerConnection.fulfilled.match(result)) toast.success(`Request ${action}`);
  };

  const otherPerson = (edge) =>
    edge.requester?._id === user?._id ? edge.recipient : edge.requester;

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col gap-4 border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-bold uppercase tracking-wide text-emerald-700">Professional network</p>
            <h1 className="mt-1 text-2xl font-bold text-slate-950">People and connections</h1>
          </div>
          <form className="flex w-full max-w-md" onSubmit={submitSearch}>
            <input className="min-w-0 flex-1 border border-slate-300 px-4 py-2.5" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search people" />
            <button className="grid w-11 place-items-center bg-slate-950 text-white" type="submit" aria-label="Search"><Search size={18} /></button>
          </form>
        </div>

        <div className="mt-5 flex border-b border-slate-300">
          {["discover", "connections", "requests"].map((item) => (
            <button key={item} type="button" onClick={() => setView(item)} className={`px-5 py-3 text-sm font-bold capitalize ${view === item ? "border-b-2 border-emerald-700 text-emerald-800" : "text-slate-600"}`}>
              {item}{item === "requests" && connections.incoming.length ? ` (${connections.incoming.length})` : ""}
            </button>
          ))}
        </div>

        {view === "discover" && (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {peopleStatus === "loading" ? <p>Loading people...</p> : people.map((person) => {
              const status = person.connection?.status;
              return (
                <article className="border border-slate-200 bg-white p-5 shadow-sm" key={person._id}>
                  <div className="flex items-start gap-3">
                    <NetworkAvatar user={person} size="lg" />
                    <div className="min-w-0">
                      <Link className="font-bold text-slate-950 hover:text-emerald-700" to={`/network/profile/${person._id}`}>{person.name}</Link>
                      <p className="mt-1 text-sm text-slate-600">{person.professionalProfile?.headline || person.bio || person.user_type}</p>
                      {person.professionalProfile?.location && <p className="mt-1 text-xs text-slate-500">{person.professionalProfile.location}</p>}
                    </div>
                  </div>
                  <button className="mt-5 flex w-full items-center justify-center gap-2 border border-emerald-700 px-4 py-2.5 text-sm font-bold text-emerald-800 disabled:border-slate-300 disabled:text-slate-500" type="button" disabled={status === "pending" || status === "accepted"} onClick={() => connect(person._id)}>
                    {status === "accepted" ? <Users size={17} /> : <UserPlus size={17} />}
                    {status === "accepted" ? "Connected" : status === "pending" ? "Pending" : "Connect"}
                  </button>
                </article>
              );
            })}
          </div>
        )}

        {view === "connections" && (
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {connections.accepted.map((edge) => {
              const person = otherPerson(edge);
              return <Link key={edge._id} to={`/network/profile/${person?._id}`} className="flex items-center gap-3 border border-slate-200 bg-white p-4 shadow-sm hover:border-emerald-600"><NetworkAvatar user={person} /><div><p className="font-bold text-slate-950">{person?.name}</p><p className="text-sm capitalize text-slate-500">{person?.user_type}</p></div></Link>;
            })}
          </div>
        )}

        {view === "requests" && (
          <div className="mt-5 space-y-3">
            {connections.incoming.length ? connections.incoming.map((edge) => (
              <article key={edge._id} className="flex flex-col gap-4 border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
                <NetworkAvatar user={edge.requester} />
                <div className="min-w-0 flex-1"><p className="font-bold text-slate-950">{edge.requester?.name}</p><p className="text-sm capitalize text-slate-500">{edge.requester?.user_type}</p></div>
                <div className="flex gap-2"><button className="inline-flex items-center gap-2 bg-emerald-700 px-4 py-2 text-sm font-bold text-white" onClick={() => respond(edge._id, "accepted")}><Check size={16} /> Accept</button><button className="inline-flex items-center gap-2 border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700" onClick={() => respond(edge._id, "declined")}><X size={16} /> Decline</button></div>
              </article>
            )) : <div className="border border-slate-200 bg-white p-10 text-center text-slate-600">No pending requests.</div>}
          </div>
        )}
      </div>
    </div>
  );
};

export default People;
