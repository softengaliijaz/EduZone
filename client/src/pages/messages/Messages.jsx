import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import { Archive, MessageSquarePlus, Search, Send } from "lucide-react";
import toast from "react-hot-toast";
import NetworkAvatar from "../../components/network/NetworkAvatar";
import { fetchConnections } from "../../features/network/networkSlice";
import {
  fetchConversations,
  fetchMessages,
  markConversationRead,
  receiveConversation,
  receiveMessage,
  sendMessage,
  setActiveConversation,
  setTyping,
  startConversation,
} from "../../features/messaging/messagingSlice";
import { getSocket } from "../../services/socket";

const Messages = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { conversationId } = useParams();
  const { user } = useSelector((state) => state.auth);
  const { connections } = useSelector((state) => state.network);
  const {
    conversations,
    messagesByConversation,
    activeConversationId,
    typingByConversation,
    messagesStatus,
    sendStatus,
  } = useSelector((state) => state.messaging);
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const [starting, setStarting] = useState(false);
  const endRef = useRef(null);
  const typingTimer = useRef(null);

  const activeId = conversationId || activeConversationId;
  const active = conversations.find((item) => item._id === activeId);
  const messages = messagesByConversation[activeId] || [];
  const otherMember = useCallback(
    (conversation) =>
      conversation?.participants?.find((participant) => participant._id !== user?._id),
    [user?._id],
  );
  const filtered = useMemo(
    () => conversations.filter((conversation) => {
      const person = otherMember(conversation);
      return `${person?.name || ""} ${conversation.lastMessagePreview || ""}`
        .toLowerCase()
        .includes(search.toLowerCase());
    }),
    [conversations, otherMember, search],
  );

  useEffect(() => {
    dispatch(fetchConversations());
    dispatch(fetchConnections());
  }, [dispatch]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return undefined;
    const onMessage = (payload) => dispatch(receiveMessage(payload));
    const onConversation = (payload) => dispatch(receiveConversation(payload));
    const onTypingStart = (payload) => dispatch(setTyping({ ...payload, active: true }));
    const onTypingStop = (payload) => dispatch(setTyping({ ...payload, active: false }));
    socket.on("message:new", onMessage);
    socket.on("conversation:created", onConversation);
    socket.on("typing:start", onTypingStart);
    socket.on("typing:stop", onTypingStop);
    return () => {
      socket.off("message:new", onMessage);
      socket.off("conversation:created", onConversation);
      socket.off("typing:start", onTypingStart);
      socket.off("typing:stop", onTypingStop);
    };
  }, [dispatch]);

  useEffect(() => {
    if (!activeId) return;
    dispatch(setActiveConversation(activeId));
    dispatch(fetchMessages(activeId));
    dispatch(markConversationRead(activeId));
    getSocket()?.emit("conversation:join", activeId);
  }, [activeId, dispatch]);

  useEffect(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), [messages.length]);

  const chooseConversation = (id) => navigate(`/messages/${id}`);
  const beginConversation = async (memberId) => {
    const result = await dispatch(startConversation(memberId));
    if (startConversation.fulfilled.match(result)) {
      setStarting(false);
      navigate(`/messages/${result.payload._id}`);
      getSocket()?.emit("conversation:join", result.payload._id);
    } else toast.error(result.payload?.message || "Conversation could not be started");
  };

  const updateDraft = (value) => {
    setDraft(value);
    if (!activeId) return;
    const socket = getSocket();
    socket?.emit("typing:start", activeId);
    window.clearTimeout(typingTimer.current);
    typingTimer.current = window.setTimeout(() => socket?.emit("typing:stop", activeId), 900);
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!draft.trim() || !activeId) return;
    const body = draft.trim();
    setDraft("");
    getSocket()?.emit("typing:stop", activeId);
    const result = await dispatch(sendMessage({ conversationId: activeId, body }));
    if (sendMessage.rejected.match(result)) {
      setDraft(body);
      toast.error(result.payload?.message || "Message could not be sent");
    }
  };

  return (
    <div className="min-h-[calc(100vh-4.25rem)] bg-slate-100 p-3 sm:p-5">
      <div className="mx-auto grid h-[calc(100vh-6.75rem)] max-w-7xl grid-cols-1 overflow-hidden border border-slate-200 bg-white shadow-sm md:grid-cols-[20rem_minmax(0,1fr)]">
        <aside className={`${activeId ? "hidden md:flex" : "flex"} min-h-0 flex-col border-r border-slate-200`}>
          <div className="flex items-center justify-between border-b border-slate-200 p-4">
            <div><p className="text-xs font-bold uppercase tracking-wide text-emerald-700">Network</p><h1 className="text-xl font-bold text-slate-950">Messages</h1></div>
            <button className="grid h-10 w-10 place-items-center border border-slate-300 text-slate-700" type="button" onClick={() => setStarting((value) => !value)} title="New message"><MessageSquarePlus size={19} /></button>
          </div>
          {starting && (
            <div className="max-h-56 overflow-y-auto border-b border-slate-200 bg-slate-50 p-3">
              <p className="mb-2 text-xs font-bold uppercase text-slate-500">Start with a connection</p>
              {connections.accepted.length ? connections.accepted.map((edge) => {
                const person = edge.requester?._id === user?._id ? edge.recipient : edge.requester;
                return <button className="flex w-full items-center gap-3 p-2 text-left hover:bg-white" type="button" key={edge._id} onClick={() => beginConversation(person._id)}><NetworkAvatar user={person} /><span className="truncate text-sm font-semibold text-slate-900">{person.name}</span></button>;
              }) : <p className="p-2 text-sm text-slate-500">Connect with people to message them.</p>}
            </div>
          )}
          <label className="relative m-3 block"><Search className="absolute left-3 top-2.5 text-slate-400" size={17} /><input className="w-full border border-slate-300 py-2 pl-10 pr-3 text-sm" placeholder="Search conversations" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {filtered.map((conversation) => {
              const person = otherMember(conversation);
              return <button className={`flex w-full gap-3 border-t border-slate-100 p-4 text-left hover:bg-slate-50 ${conversation._id === activeId ? "bg-emerald-50" : ""}`} type="button" key={conversation._id} onClick={() => chooseConversation(conversation._id)}><NetworkAvatar user={person} /><span className="min-w-0 flex-1"><span className="flex items-center justify-between gap-2"><strong className="truncate text-sm text-slate-950">{person?.name || conversation.name}</strong>{conversation.unreadCount > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-emerald-700 px-1 text-[11px] font-bold text-white">{conversation.unreadCount}</span>}</span><span className="mt-1 block truncate text-xs text-slate-500">{conversation.lastMessagePreview || "Start the conversation"}</span></span></button>;
            })}
          </div>
        </aside>

        <section className={`${activeId ? "flex" : "hidden md:flex"} min-h-0 flex-col`}>
          {active ? <>
            <header className="flex h-[4.5rem] items-center gap-3 border-b border-slate-200 px-4"><button className="text-sm font-bold text-emerald-700 md:hidden" type="button" onClick={() => navigate("/messages")}>Back</button><NetworkAvatar user={otherMember(active)} /><div className="min-w-0 flex-1"><h2 className="truncate font-bold text-slate-950">{otherMember(active)?.name}</h2><p className="truncate text-xs text-slate-500">{typingByConversation[activeId] ? `${typingByConversation[activeId]} is typing...` : otherMember(active)?.bio || "EduZone connection"}</p></div><button className="grid h-9 w-9 place-items-center text-slate-500" title="Archive conversation" type="button"><Archive size={18} /></button></header>
            <div className="min-h-0 flex-1 overflow-y-auto bg-slate-50 p-4 sm:p-6">
              {messagesStatus === "loading" && !messages.length ? <p className="text-center text-sm text-slate-500">Loading messages...</p> : messages.map((message) => {
                const mine = message.senderId?._id === user?._id;
                return <div className={`mb-3 flex ${mine ? "justify-end" : "justify-start"}`} key={message._id}><div className={`max-w-[78%] px-4 py-2.5 text-sm leading-6 ${mine ? "bg-emerald-700 text-white" : "border border-slate-200 bg-white text-slate-800"}`}><p className="whitespace-pre-wrap">{message.body}</p><p className={`mt-1 text-[10px] ${mine ? "text-emerald-100" : "text-slate-400"}`}>{new Date(message.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</p></div></div>;
              })}
              <div ref={endRef} />
            </div>
            <form className="flex gap-2 border-t border-slate-200 p-3 sm:p-4" onSubmit={submit}><textarea className="max-h-32 min-h-11 flex-1 resize-none border border-slate-300 px-3 py-2.5 text-sm" rows={1} value={draft} onChange={(event) => updateDraft(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); submit(event); } }} placeholder="Write a message" /><button className="grid h-11 w-11 place-items-center bg-emerald-700 text-white disabled:bg-slate-300" type="submit" disabled={!draft.trim() || sendStatus === "loading"} title="Send message"><Send size={18} /></button></form>
          </> : <div className="grid flex-1 place-items-center p-8 text-center"><div><MessageSquarePlus className="mx-auto text-emerald-700" size={42} /><h2 className="mt-4 text-xl font-bold text-slate-950">Your conversations</h2><p className="mt-2 text-sm text-slate-500">Choose a conversation or start one with a connection.</p></div></div>}
        </section>
      </div>
    </div>
  );
};

export default Messages;
