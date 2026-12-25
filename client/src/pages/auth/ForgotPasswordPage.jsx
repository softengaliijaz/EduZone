import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Mail, LoaderCircle } from "lucide-react";
import axiosInstance from "../../services/axios";
import AuthVisualPanel from "../../components/auth/AuthVisualPanel";

const ForgotPasswordPage = () => {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("idle");
  const [message, setMessage] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    setStatus("loading");
    try {
      const response = await axiosInstance.post("/api/auth/forgot-password", {
        email: email.trim(),
      });
      setMessage(response.data.message);
      setStatus("sent");
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Could not process the request.",
      );
      setStatus("error");
    }
  };

  return (
    <div className="auth-layout">
      <AuthVisualPanel mode="login" />
      <main className="auth-main">
        <section className="auth-card" aria-labelledby="forgot-title">
          <div className="auth-card__heading">
            <span className="auth-kicker">ACCOUNT RECOVERY</span>
            <h1 id="forgot-title">Forgot your password?</h1>
            <p>
              Enter your email and we will send reset instructions if the
              account exists.
            </p>
          </div>
          <form className="auth-form" onSubmit={submit}>
            <label className="auth-label" htmlFor="forgot-email">
              Email address
            </label>
            <div className="auth-field">
              <Mail className="auth-field__icon" size={18} aria-hidden="true" />
              <input
                id="forgot-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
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
              Send reset instructions
            </button>
          </form>
          <div className="auth-card__footer">
            <Link to="/login">Back to sign in</Link>
          </div>
        </section>
      </main>
    </div>
  );
};

export default ForgotPasswordPage;
