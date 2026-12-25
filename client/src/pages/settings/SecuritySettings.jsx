import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { LockKeyhole, Monitor, ShieldCheck, LogOut } from "lucide-react";
import { toast } from "react-hot-toast";
import axiosInstance from "../../services/axios";

const SecuritySettings = () => {
  const { user } = useSelector((state) => state.auth);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changing, setChanging] = useState(false);

  useEffect(() => {
    axiosInstance
      .get("/api/auth/sessions")
      .then((response) => setSessions(response.data.data.sessions))
      .catch((error) =>
        toast.error(
          error.response?.data?.message || "Could not load sessions.",
        ),
      )
      .finally(() => setLoading(false));
  }, []);

  const changePassword = async (event) => {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }
    setChanging(true);
    try {
      await axiosInstance.post("/api/auth/change-password", {
        currentPassword,
        newPassword,
      });
      toast.success("Password changed. Sign in again.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Could not change password.",
      );
    } finally {
      setChanging(false);
    }
  };

  const revokeSession = async (sessionId) => {
    try {
      await axiosInstance.delete(`/api/auth/sessions/${sessionId}`);
      setSessions((items) =>
        items.filter((item) => item.sessionId !== sessionId),
      );
      toast.success("Session revoked.");
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not revoke session.");
    }
  };

  const logoutOthers = async () => {
    try {
      await axiosInstance.post("/api/auth/logout-others");
      setSessions((items) => items.filter((item) => item.isCurrent));
      toast.success("Other sessions signed out.");
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Could not sign out other sessions.",
      );
    }
  };

  return (
    <main className="mx-auto min-h-screen max-w-5xl px-4 py-10 sm:px-6">
      <header className="mb-8">
        <p className="text-sm font-bold text-emerald-700">ACCOUNT SECURITY</p>
        <h1 className="mt-2 text-3xl font-bold text-slate-950">
          Security settings
        </h1>
      </header>

      <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex items-center gap-3">
          <ShieldCheck className="text-emerald-700" />
          <h2 className="text-xl font-bold">Security overview</h2>
        </div>
        <dl className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-sm text-slate-500">Account status</dt>
            <dd className="font-semibold">
              {user?.account_status || "active"}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-slate-500">Email verification</dt>
            <dd className="font-semibold">
              {user?.email_verified_at ? "Verified" : "Not verified"}
            </dd>
          </div>
        </dl>
      </section>

      <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex items-center gap-3">
          <LockKeyhole className="text-emerald-700" />
          <h2 className="text-xl font-bold">Change password</h2>
        </div>
        <form
          className="mt-5 grid gap-4 sm:grid-cols-2"
          onSubmit={changePassword}
        >
          <label className="sm:col-span-2 text-sm font-semibold">
            Current password
            <input
              className="mt-2 w-full border border-slate-300 px-3 py-2.5"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              required
            />
          </label>
          <label className="text-sm font-semibold">
            New password
            <input
              className="mt-2 w-full border border-slate-300 px-3 py-2.5"
              type="password"
              autoComplete="new-password"
              minLength={15}
              maxLength={128}
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              required
            />
          </label>
          <label className="text-sm font-semibold">
            Confirm password
            <input
              className="mt-2 w-full border border-slate-300 px-3 py-2.5"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              required
            />
          </label>
          <button
            className="w-fit rounded-lg bg-emerald-700 px-5 py-3 font-bold text-white disabled:bg-slate-400"
            type="submit"
            disabled={changing}
          >
            Change password
          </button>
        </form>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Monitor className="text-emerald-700" />
            <h2 className="text-xl font-bold">Active sessions</h2>
          </div>
          <button
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-bold"
            type="button"
            onClick={logoutOthers}
          >
            <LogOut size={16} /> Sign out others
          </button>
        </div>
        {loading ? (
          <p className="mt-5 text-slate-500">Loading sessions…</p>
        ) : (
          <div className="mt-5 grid gap-3">
            {sessions.map((session) => (
              <article
                className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between"
                key={session.sessionId}
              >
                <div>
                  <p className="font-bold">
                    {session.browser} on {session.operatingSystem}
                    {session.isCurrent ? " · Current" : ""}
                  </p>
                  <p className="text-sm text-slate-500">
                    Last active {new Date(session.lastUsedAt).toLocaleString()}
                  </p>
                </div>
                {!session.isCurrent && (
                  <button
                    className="rounded-lg border border-red-200 px-3 py-2 text-sm font-bold text-red-700"
                    type="button"
                    onClick={() => revokeSession(session.sessionId)}
                  >
                    Revoke
                  </button>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
};

export default SecuritySettings;
