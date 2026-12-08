"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowLeft,
  BadgeCheck,
  Check,
  FileCheck2,
  LayoutDashboard,
  ListChecks,
  LogOut,
  RefreshCw,
  Search,
  ShieldCheck,
  UserCog,
  Users,
} from "lucide-react";
import Notice from "./Notice";
import { api } from "../lib/client-api";
import { ID_TYPE_LABELS, KIND_LABELS, ROLE_LABELS, formatDate, initials } from "../lib/catalog";

const VIEWS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "members", label: "Members", icon: Users },
  { id: "listings", label: "Listings", icon: ListChecks },
  { id: "reviews", label: "Verification", icon: BadgeCheck },
  { id: "audit", label: "Audit log", icon: Activity },
];

function StatusBadge({ status }) {
  return <span className={`status-badge status-badge--${status}`}><span />{String(status || "unknown").replaceAll("_", " ")}</span>;
}

function Empty({ icon: Icon, title, copy }) {
  return <div className="admin-empty"><Icon size={29} /><h3>{title}</h3><p>{copy}</p></div>;
}

export default function AdminDashboard() {
  const [user, setUser] = useState(undefined);
  const [view, setView] = useState("overview");
  const [overview, setOverview] = useState({ metrics: {}, recentUsers: [], recentListings: [], audit: [] });
  const [members, setMembers] = useState([]);
  const [listings, setListings] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [reviewNotes, setReviewNotes] = useState({});
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    api("/api/auth/me").then(({ user: current }) => {
      if (!current?.is_admin) {
        window.location.replace("/admin/login");
        return;
      }
      setUser(current);
      refreshAll();
    }).catch(() => window.location.replace("/admin/login"));
  }, []);

  async function refreshAll() {
    setLoading(true);
    try {
      const [overviewResult, memberResult, listingResult, reviewResult] = await Promise.all([
        api("/api/admin/overview"),
        api("/api/admin/users"),
        api("/api/admin/listings"),
        api("/api/admin/reviews"),
      ]);
      setOverview(overviewResult);
      setMembers(memberResult.users);
      setListings(listingResult.listings);
      setReviews(reviewResult.reviews);
    } catch (error) {
      setNotice({ type: "error", text: error.message });
    } finally {
      setLoading(false);
    }
  }

  async function signOut() {
    await api("/api/auth/logout", { method: "POST", body: "{}" }).catch(() => {});
    window.location.replace("/admin/login");
  }

  async function changeListingStatus(id, status) {
    setBusy(true);
    try {
      await api(`/api/admin/listings/${id}`, { method: "PATCH", body: JSON.stringify({ status }) });
      setListings((items) => items.map((item) => item.id === id ? { ...item, status } : item));
      setNotice({ type: "success", text: `Listing status changed to ${status}.` });
      const next = await api("/api/admin/overview");
      setOverview(next);
    } catch (error) {
      setNotice({ type: "error", text: error.message });
    } finally {
      setBusy(false);
    }
  }

  async function changeAdminRole(id, adminRole) {
    setBusy(true);
    try {
      const { user: updated } = await api(`/api/admin/users/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ adminRole }),
      });
      setMembers((items) => items.map((item) => item.id === id ? { ...item, ...updated } : item));
      setNotice({ type: "success", text: `${updated.display_name}'s access is now ${adminRole.replace("_", " ")}.` });
      setOverview(await api("/api/admin/overview"));
    } catch (error) {
      setNotice({ type: "error", text: error.message });
    } finally {
      setBusy(false);
    }
  }

  async function decideReview(id, decision) {
    setBusy(true);
    try {
      await api(`/api/admin/reviews/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ decision, note: reviewNotes[id] || "" }),
      });
      setReviews((items) => items.filter((item) => item.id !== id));
      setNotice({ type: "success", text: `Verification ${decision}.` });
      await refreshAll();
    } catch (error) {
      setNotice({ type: "error", text: error.message });
    } finally {
      setBusy(false);
    }
  }

  const filteredMembers = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return members;
    return members.filter((item) => [item.display_name, item.email, item.city, item.role].some((value) => String(value || "").toLowerCase().includes(needle)));
  }, [members, query]);

  const filteredListings = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return listings;
    return listings.filter((item) => [item.title, item.category, item.owner_name, item.city].some((value) => String(value || "").toLowerCase().includes(needle)));
  }, [listings, query]);

  const title = [...VIEWS, { id: "team", label: "Admin team" }].find((item) => item.id === view)?.label || "Administration";
  const metrics = overview.metrics || {};

  if (user === undefined) return <main className="workspace-loading"><img src="/zekor-symbol.png" alt="" /><span>Checking administration access...</span></main>;

  return (
    <main className="admin-page">
      <aside className="admin-sidebar">
        <Link className="brand workspace-brand" href="/"><img src="/zekor-symbol.png" alt="" /><span>Zekor</span></Link>
        <div className="admin-portal-label"><ShieldCheck size={17} /><span>Administration</span></div>
        <nav className="admin-nav" aria-label="Administration">
          {VIEWS.map(({ id, label, icon: Icon }) => <button className={view === id ? "is-active" : ""} type="button" key={id} onClick={() => { setView(id); setQuery(""); }}><Icon size={18} /><span>{label}</span>{id === "reviews" && reviews.length > 0 && <em>{reviews.length}</em>}</button>)}
          {user.admin_role === "super_admin" && <button className={view === "team" ? "is-active" : ""} type="button" onClick={() => { setView("team"); setQuery(""); }}><UserCog size={18} /><span>Admin team</span></button>}
        </nav>
        <div className="admin-account"><span className="avatar avatar--small">{initials(user.display_name)}</span><div><strong>{user.display_name}</strong><small>{user.admin_role.replace("_", " ")}</small></div></div>
        <div className="admin-sidebar-bottom"><Link href="/"><ArrowLeft size={17} /> Marketplace</Link><button type="button" onClick={signOut}><LogOut size={17} /> Sign out</button></div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div><p>Zekor operations</p><h1>{title}</h1></div>
          <button className="button button--quiet" type="button" onClick={refreshAll} disabled={loading}><RefreshCw size={16} /> {loading ? "Refreshing..." : "Refresh data"}</button>
        </header>
        <nav className="admin-mobile-nav" aria-label="Administration sections">{VIEWS.map(({ id, label, icon: Icon }) => <button className={view === id ? "is-active" : ""} type="button" key={id} onClick={() => setView(id)}><Icon size={17} /><span>{label}</span></button>)}{user.admin_role === "super_admin" && <button className={view === "team" ? "is-active" : ""} type="button" onClick={() => setView("team")}><UserCog size={17} /><span>Team</span></button>}</nav>

        <div className="admin-content">
          {loading && <div className="workspace-progress" />}

          {view === "overview" && (
            <div className="admin-overview">
              <section className="admin-welcome"><div><p className="eyebrow"><span /> Platform status</p><h2>Good {new Date().getHours() < 12 ? "morning" : new Date().getHours() < 18 ? "afternoon" : "evening"}, {user.display_name}.</h2><p>Here is the current state of Zekor membership and marketplace activity.</p></div><div><strong>{metrics.pending_reviews || 0}</strong><span>reviews waiting</span></div></section>
              <section className="admin-metric-grid">
                <div><span><Users size={18} /></span><small>Total members</small><strong>{metrics.total_users || 0}</strong><em>{metrics.verified_users || 0} verified</em></div>
                <div><span><ListChecks size={18} /></span><small>All listings</small><strong>{metrics.total_listings || 0}</strong><em>{metrics.published_listings || 0} published</em></div>
                <div><span><BadgeCheck size={18} /></span><small>Pending reviews</small><strong>{metrics.pending_reviews || 0}</strong><em>Identity queue</em></div>
                <div><span><Activity size={18} /></span><small>Conversations</small><strong>{metrics.conversations || 0}</strong><em>{metrics.admin_users || 0} administrators</em></div>
              </section>
              <div className="admin-overview-grid">
                <section className="admin-section"><div className="admin-section-head"><div><p className="kicker">Newest accounts</p><h2>Recent members</h2></div><button type="button" onClick={() => setView("members")}>View all</button></div><div className="admin-compact-list">{overview.recentUsers.map((item) => <div key={item.id}><span className="avatar avatar--small">{initials(item.display_name)}</span><span><strong>{item.display_name}</strong><small>{item.email}</small></span><StatusBadge status={item.verification_status} /></div>)}</div></section>
                <section className="admin-section"><div className="admin-section-head"><div><p className="kicker">Marketplace</p><h2>Recent listings</h2></div><button type="button" onClick={() => setView("listings")}>View all</button></div><div className="admin-compact-list">{overview.recentListings.map((item) => <div key={item.id}><span className="admin-kind">{KIND_LABELS[item.kind]?.slice(0, 1)}</span><span><strong>{item.title}</strong><small>{item.owner_name} / {item.city}</small></span><StatusBadge status={item.status} /></div>)}</div></section>
              </div>
            </div>
          )}

          {(view === "members" || view === "team") && (
            <section className="admin-section admin-section--full">
              <div className="admin-section-head"><div><p className="kicker">{view === "team" ? "Access control" : "Account directory"}</p><h2>{view === "team" ? "Administration team" : "Members"}</h2><p>{view === "team" ? "Assign or remove privileged platform access." : "Review account, profile, and activity details."}</p></div><label className="admin-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search accounts" /></label></div>
              <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Account</th><th>Profile</th><th>Verification</th><th>Activity</th><th>Access</th></tr></thead><tbody>{filteredMembers.filter((item) => view !== "team" || item.admin_role !== "member").map((item) => <tr key={item.id}><td><div className="admin-identity"><span className="avatar avatar--small">{initials(item.display_name)}</span><span><strong>{item.display_name}</strong><small>{item.email}</small></span></div></td><td><strong>{ROLE_LABELS[item.role]}</strong><small>{item.city || "Location not set"}</small></td><td><StatusBadge status={item.verification_status} /></td><td><strong>{item.listing_count} listings</strong><small>{item.enquiry_count} enquiries</small></td><td>{user.admin_role === "super_admin" ? <select value={item.admin_role} disabled={busy || item.id === user.id} onChange={(event) => changeAdminRole(item.id, event.target.value)} aria-label={`Access level for ${item.display_name}`}><option value="member">Member</option><option value="admin">Admin</option><option value="super_admin">Super admin</option></select> : <StatusBadge status={item.admin_role} />}</td></tr>)}</tbody></table></div>
            </section>
          )}

          {view === "listings" && (
            <section className="admin-section admin-section--full"><div className="admin-section-head"><div><p className="kicker">Marketplace moderation</p><h2>All listings</h2><p>Inspect ownership and control marketplace visibility.</p></div><label className="admin-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search listings" /></label></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Listing</th><th>Owner</th><th>Location</th><th>Created</th><th>Status</th></tr></thead><tbody>{filteredListings.map((item) => <tr key={item.id}><td><strong>{item.title}</strong><small>{KIND_LABELS[item.kind]} / {item.category}</small></td><td><strong>{item.owner_name}</strong><small>{item.owner_email}</small></td><td>{item.city}</td><td>{formatDate(item.created_at)}</td><td><select value={item.status} disabled={busy} onChange={(event) => changeListingStatus(item.id, event.target.value)} aria-label={`Status for ${item.title}`}><option value="published">Published</option><option value="paused">Paused</option><option value="closed">Closed</option></select></td></tr>)}</tbody></table></div></section>
          )}

          {view === "reviews" && (
            <section className="admin-section admin-section--full"><div className="admin-section-head"><div><p className="kicker">Trust operations</p><h2>Verification queue</h2><p>Compare submitted details with the encrypted identity evidence.</p></div></div>{reviews.length ? <div className="admin-review-grid">{reviews.map((review) => <article className="admin-review" key={review.id}><div className="admin-review-head"><span className="avatar">{initials(review.legal_name)}</span><div><h3>{review.legal_name}</h3><p>{review.email}</p><small>Submitted {formatDate(review.submitted_at)}</small></div></div><dl><div><dt>Identity type</dt><dd>{ID_TYPE_LABELS[review.id_type]}</dd></div><div><dt>Last four</dt><dd>{review.id_number_last4}</dd></div><div><dt>Date of birth</dt><dd>{String(review.date_of_birth).slice(0, 10)}</dd></div><div><dt>Address</dt><dd>{review.address}</dd></div></dl><div className="review-documents">{review.documents.map((document) => <a className="button button--quiet" href={`/api/admin/reviews/${review.id}/documents/${document.id}`} target="_blank" rel="noreferrer" key={document.id}><FileCheck2 size={16} /> {document.name}</a>)}</div><label className="field-group"><span>Reviewer note</span><textarea value={reviewNotes[review.id] || ""} onChange={(event) => setReviewNotes({ ...reviewNotes, [review.id]: event.target.value })} rows="3" maxLength="500" placeholder="Required for rejection" /></label><div className="admin-review-actions"><button className="button button--quiet button--danger" type="button" disabled={busy} onClick={() => decideReview(review.id, "rejected")}>Reject</button><button className="button button--primary" type="button" disabled={busy} onClick={() => decideReview(review.id, "approved")}><Check size={16} /> Approve</button></div></article>)}</div> : <Empty icon={BadgeCheck} title="The queue is clear" copy="There are no pending identity reviews." />}</section>
          )}

          {view === "audit" && (
            <section className="admin-section admin-section--full"><div className="admin-section-head"><div><p className="kicker">Accountability</p><h2>Recent audit events</h2><p>Privileged verification, moderation, and role changes appear here.</p></div></div>{overview.audit.length ? <div className="audit-list">{overview.audit.map((item) => <div key={item.id}><span><Activity size={16} /></span><div><strong>{item.event_type.replaceAll(".", " ")}</strong><small>{item.actor_name || "System"} / {formatDate(item.created_at)}</small></div><code>{String(item.subject_id || "platform").slice(0, 8)}</code></div>)}</div> : <Empty icon={Activity} title="No audit events yet" copy="Administrative actions will be recorded here." />}</section>
          )}
        </div>
      </div>
      <Notice notice={notice} onClose={() => setNotice(null)} />
    </main>
  );
}
