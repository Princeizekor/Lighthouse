"use client";

import { useEffect, useState } from "react";
import { ArrowRight, LockKeyhole, ShieldCheck } from "lucide-react";
import Modal from "./Modal";
import { api } from "../lib/client-api";
import { ROLE_LABELS } from "../lib/catalog";

export default function AuthModal({ open, initialMode = "register", onClose, onAuthenticated }) {
  const [mode, setMode] = useState(initialMode);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setError("");
    }
  }, [initialMode, open]);

  function switchMode(nextMode) {
    setMode(nextMode);
    setError("");
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form.entries());
    try {
      const { user } = await api(`/api/auth/${mode}`, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      onAuthenticated(user, mode);
      onClose();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      eyebrow={mode === "register" ? "Create your profile" : "Welcome back"}
      title={mode === "register" ? "Join a marketplace built on trust." : "Log in to your Zekor account."}
    >
      <div className="auth-tabs" role="tablist" aria-label="Account access">
        <button type="button" className={mode === "register" ? "is-active" : ""} onClick={() => switchMode("register")}>Create account</button>
        <button type="button" className={mode === "login" ? "is-active" : ""} onClick={() => switchMode("login")}>Log in</button>
      </div>

      <form className="form-stack" onSubmit={submit}>
        {error && <div className="form-alert form-alert--error">{error}</div>}
        {mode === "register" && (
          <>
            <label className="field-group">
              <span>Name or business name</span>
              <input name="displayName" minLength="2" maxLength="80" autoComplete="name" required />
            </label>
            <div className="form-grid">
              <label className="field-group">
                <span>I am joining as</span>
                <select name="role" defaultValue="customer" required>
                  {Object.entries(ROLE_LABELS).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
                </select>
              </label>
              <label className="field-group">
                <span>City</span>
                <input name="city" minLength="2" maxLength="80" autoComplete="address-level2" required />
              </label>
            </div>
          </>
        )}
        <label className="field-group">
          <span>Email address</span>
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label className="field-group">
          <span>Password</span>
          <input
            name="password"
            type="password"
            minLength={mode === "register" ? 10 : 1}
            maxLength="128"
            autoComplete={mode === "register" ? "new-password" : "current-password"}
            required
          />
          {mode === "register" && <small>Use at least 10 characters. Keep this password unique to Zekor.</small>}
        </label>
        <button className="button button--primary button--full" type="submit" disabled={busy}>
          {busy ? "Please wait..." : mode === "register" ? "Create my profile" : "Log in"}
          {!busy && <ArrowRight size={17} />}
        </button>
      </form>

      <div className="security-note">
        {mode === "register" ? <ShieldCheck size={19} /> : <LockKeyhole size={19} />}
        <p>{mode === "register" ? "You can browse immediately. Identity screening unlocks publishing and messaging." : "Your session is stored in a secure, HTTP-only cookie."}</p>
      </div>
    </Modal>
  );
}
