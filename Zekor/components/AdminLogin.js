"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, LockKeyhole, ShieldCheck } from "lucide-react";
import { api } from "../lib/client-api";

export default function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [localAccess, setLocalAccess] = useState(false);

  useEffect(() => {
    setLocalAccess(["localhost", "127.0.0.1"].includes(window.location.hostname));
    api("/api/auth/me").then(({ user }) => {
      if (user?.is_admin) window.location.replace("/admin");
    }).catch(() => {});
  }, []);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { user } = await api("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      if (!user.is_admin || !["admin", "super_admin"].includes(user.admin_role)) {
        await api("/api/auth/logout", { method: "POST", body: "{}" });
        throw new Error("This account does not have administration access.");
      }
      window.location.replace("/admin");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  function useLocalAccount(type) {
    const superAdmin = type === "super_admin";
    setEmail(superAdmin ? "superadmin@zekor.local" : "admin@zekor.local");
    setPassword(superAdmin ? "ZekorSuper123!" : "ZekorAdmin123!");
    setError("");
  }

  return (
    <main className="admin-login-page">
      <section className="admin-login-context">
        <Link className="brand brand--admin" href="/"><img src="/zekor-symbol.png" alt="" /><span>Zekor</span></Link>
        <div>
          <p className="eyebrow"><span /> Operations portal</p>
          <h1>Marketplace administration</h1>
          <p>Review member verification, moderate listings, monitor platform activity, and manage authorized team access.</p>
        </div>
        <div className="admin-login-trust"><ShieldCheck size={22} /><span><strong>Restricted access</strong><small>Administration sessions use the same secure, HTTP-only account session as Zekor.</small></span></div>
      </section>

      <section className="admin-login-form-wrap">
        <Link className="admin-back-link" href="/"><ArrowLeft size={16} /> Marketplace</Link>
        <form className="admin-login-form" onSubmit={submit}>
          <span className="admin-login-icon"><LockKeyhole size={24} /></span>
          <p className="kicker">Authorized team members</p>
          <h2>Sign in to administration</h2>
          <p>Use an administrator or super-admin account.</p>
          {error && <div className="form-alert form-alert--error">{error}</div>}
          <label className="field-group"><span>Email address</span><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required /></label>
          <label className="field-group"><span>Password</span><input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required /></label>
          <button className="button button--primary button--full" type="submit" disabled={busy}>{busy ? "Signing in..." : "Open administration"}{!busy && <ArrowRight size={17} />}</button>
          <small className="admin-member-link">Member account? <Link href="/dashboard">Open your workspace</Link></small>
        </form>

        {localAccess && (
          <div className="local-access-panel">
            <div><p className="kicker">Local development access</p><span>Choose an account to fill the credentials.</span></div>
            <button type="button" onClick={() => useLocalAccount("admin")}><strong>Admin</strong><small>Reviews and moderation</small></button>
            <button type="button" onClick={() => useLocalAccount("super_admin")}><strong>Super admin</strong><small>Includes team access</small></button>
          </div>
        )}
      </section>
    </main>
  );
}
