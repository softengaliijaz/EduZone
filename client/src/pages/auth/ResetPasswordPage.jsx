import React, { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { LockKeyhole, LoaderCircle } from "lucide-react";
import axiosInstance from "../../services/axios";
import AuthVisualPanel from "../../components/auth/AuthVisualPanel";

const ResetPasswordPage = () => {
  const [params] = useSearchParams();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [status, setStatus] = useState("idle");
  const [message, setMessage] = useState("");

  const submitPassword = async (event) => {
    event.preventDefault();
    if (password !== confirmPassword) {
      setMessage("The passwords do not match.");
      setStatus("error");
      return;
    }
    setStatus("loading");
    try {
      const response = await axiosInstance.post("/api/auth/reset-password", {
        token: params.get("token"),
        password,
      });
      setMessage(response.data.message);
      setStatus("success");
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Could not reset the password.",
      );
      setStatus("error");
    }
  };

  return (
    <div className="auth-layout">
      <AuthVisualPanel mode="login" />
      <main className="auth-main">
        <section className="auth-card" aria-labelledby="reset-title">
          <div className="auth-card__heading">
            <span className="auth-kicker">PASSWORD RESET</span>
            <h1 id="reset-title">Choose a new password</h1>
          </div>
          <form className="auth-form" onSubmit={submitPassword}>
            <label className="auth-label" htmlFor="new-password">
              New password
            </label>
            <div className="auth-field">
              <LockKeyhole
                className="auth-field__icon"
                size={18}
                aria-hidden="true"
              />
              <input
                id="new-password"
                type="password"
                autoComplete="new-password"
                minLength={15}
                maxLength={128}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </div>
            <label className="auth-label" htmlFor="confirm-password">
              Confirm password
            </label>
            <div className="auth-field">
              <LockKeyhole
                className="auth-field__icon"
                size={18}
                aria-hidden="true"
              />
              <input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                required
              />
            </div>
            {message && (
              <p role="status" className="auth-field-hint">
                {message}
              </p>
            )}
            <button
              className="auth-submit"
              type="submit"
              disabled={status === "loading"}
            >
              {status === "loading" ? (
                <LoaderCircle className="animate-spin" size={18} />
              ) : null}
              Reset password
            </button>
          </form>
          {status === "success" && (
            <div className="auth-card__footer">
              <Link to="/login">Sign in</Link>
            </div>
          )}
        </section>
      </main>
    </div>
  );
};

export default ResetPasswordPage;
