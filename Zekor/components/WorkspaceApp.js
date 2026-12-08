"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  BriefcaseBusiness,
  Check,
  CheckCircle2,
  CircleUserRound,
  FileCheck2,
  LayoutDashboard,
  ListChecks,
  KeyRound,
  LockKeyhole,
  LogOut,
  MapPin,
  MessageSquareText,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Send,
  Settings2,
  ShieldCheck,
  Store,
  UserRoundCog,
} from "lucide-react";
import AuthModal from "./AuthModal";
import ListingForm from "./ListingForm";
import Modal from "./Modal";
import Notice from "./Notice";
import { api } from "../lib/client-api";
import { ID_TYPE_LABELS, KIND_LABELS, ROLE_LABELS, formatDate, initials } from "../lib/catalog";

const VIEWS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "listings", label: "My listings", icon: ListChecks },
  { id: "messages", label: "Messages", icon: MessageSquareText },
  { id: "verification", label: "Verification", icon: BadgeCheck },
  { id: "profile", label: "Profile", icon: CircleUserRound },
  { id: "security", label: "Security", icon: KeyRound },
];

function StatusBadge({ status }) {
  return <span className={`status-badge status-badge--${status}`}><span />{String(status).replaceAll("_", " ")}</span>;
}

function Empty({ icon: Icon = Store, title, copy, action }) {
  return <div className="workspace-empty"><Icon size={28} /><h3>{title}</h3><p>{copy}</p>{action}</div>;
}

export default function WorkspaceApp() {
  const [user, setUser] = useState(undefined);
  const [authOpen, setAuthOpen] = useState(false);
  const [data, setData] = useState({ listings: [], inquiries: [], metrics: {} });
  const [view, setView] = useState("overview");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [listingModal, setListingModal] = useState(null);
  const [selectedInquiry, setSelectedInquiry] = useState(null);
  const [reply, setReply] = useState("");
  const [verification, setVerification] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [reviewNotes, setReviewNotes] = useState({});

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("view");
    if (requested && [...VIEWS.map((item) => item.id), "admin"].includes(requested)) setView(requested);
    api("/api/auth/me")
      .then(({ user: current }) => {
        setUser(current);
        if (!current) setAuthOpen(true);
      })
      .catch(() => setUser(null));
  }, []);

  useEffect(() => {
    if (!user) {
      if (user === null) setLoading(false);
      return;
    }
    refreshDashboard();
  }, [user]);

  useEffect(() => {
    if (!user) return;
    window.history.replaceState(null, "", `/dashboard?view=${view}`);
    if (view === "verification") loadVerification();
    if (view === "admin" && user.is_admin) loadReviews();
  }, [view, user]);

  async function refreshDashboard() {
    setLoading(true);
    try {
      const result = await api("/api/dashboard");
      setData(result);
      if (!selectedInquiry && result.inquiries[0]) setSelectedInquiry(result.inquiries[0].id);
    } catch (error) {
      setNotice({ type: "error", text: error.message });
    } finally {
      setLoading(false);
    }
  }

  async function loadVerification() {
    try { setVerification(await api("/api/verification")); }
    catch (error) { setNotice({ type: "error", text: error.message }); }
  }

  async function loadReviews() {
    try { const result = await api("/api/admin/reviews"); setReviews(result.reviews); }
    catch (error) { setNotice({ type: "error", text: error.message }); }
  }

  async function signOut() {
    await api("/api/auth/logout", { method: "POST", body: "{}" }).catch(() => {});
    window.location.href = "/";
  }

  async function openEdit(listing) {
    setBusy(true);
    try {
      const { listing: details } = await api(`/api/listings/${listing.id}`);
      setListingModal(details);
    } catch (error) {
      setNotice({ type: "error", text: error.message });
    } finally { setBusy(false); }
  }

  async function saveListing(event) {
    event.preventDefault();
    setBusy(true);
    const payload = Object.fromEntries(new FormData(event.currentTarget).entries());
    const editing = listingModal?.id;
    try {
      await api(editing ? `/api/listings/${editing}` : "/api/listings", {
        method: editing ? "PATCH" : "POST",
        body: JSON.stringify(payload),
      });
      setListingModal(null);
      await refreshDashboard();
      setNotice({ type: "success", text: editing ? "Listing updated." : "Your listing is now live." });
    } catch (error) {
      setNotice({ type: "error", text: error.message });
    } finally { setBusy(false); }
  }

  async function changeListingStatus(listing, status) {
    setBusy(true);
    try {
      await api(`/api/listings/${listing.id}`, { method: "PATCH", body: JSON.stringify({ status }) });
      await refreshDashboard();
      setNotice({ type: "success", text: `Listing ${status}.` });
    } catch (error) { setNotice({ type: "error", text: error.message }); }
    finally { setBusy(false); }
  }

  async function sendReply(event) {
    event.preventDefault();
    setBusy(true);
    try {
      await api(`/api/inquiries/${selectedInquiry}/messages`, { method: "POST", body: JSON.stringify({ body: reply }) });
      setReply("");
      await refreshDashboard();
    } catch (error) { setNotice({ type: "error", text: error.message }); }
    finally { setBusy(false); }
  }

  async function submitVerification(event) {
    event.preventDefault();
    setBusy(true);
    try {
      const result = await api("/api/verification", { method: "POST", body: new FormData(event.currentTarget) });
      setVerification(result);
      setUser((current) => ({ ...current, verification_status: "pending" }));
      setNotice({ type: "success", text: "Your documents were submitted securely for review." });
    } catch (error) { setNotice({ type: "error", text: error.message }); }
    finally { setBusy(false); }
  }

  async function saveProfile(event) {
    event.preventDefault();
    setBusy(true);
    try {
      const payload = Object.fromEntries(new FormData(event.currentTarget).entries());
      const { user: updated } = await api("/api/profile", { method: "PATCH", body: JSON.stringify(payload) });
      setUser(updated);
      setNotice({ type: "success", text: "Profile changes saved." });
    } catch (error) { setNotice({ type: "error", text: error.message }); }
    finally { setBusy(false); }
  }

  async function savePassword(event) {
    event.preventDefault();
    setBusy(true);
    const form = event.currentTarget;
    try {
      const payload = Object.fromEntries(new FormData(form).entries());
      await api("/api/profile/password", { method: "PATCH", body: JSON.stringify(payload) });
      form.reset();
      setNotice({ type: "success", text: "Your password has been updated." });
    } catch (error) { setNotice({ type: "error", text: error.message }); }
    finally { setBusy(false); }
  }

  async function decideReview(id, decision) {
    const note = reviewNotes[id] || "";
    setBusy(true);
    try {
      await api(`/api/admin/reviews/${id}`, { method: "PATCH", body: JSON.stringify({ decision, note }) });
      setReviews((items) => items.filter((item) => item.id !== id));
      setNotice({ type: "success", text: `Verification ${decision}.` });
    } catch (error) { setNotice({ type: "error", text: error.message }); }
    finally { setBusy(false); }
  }

  const activeInquiry = useMemo(() => data.inquiries.find((item) => item.id === selectedInquiry), [data.inquiries, selectedInquiry]);
  const metrics = data.metrics || {};

  if (user === undefined || loading && !user) {
    return <main className="workspace-loading"><img src="/zekor-symbol.png" alt="" /><span>Opening your workspace...</span></main>;
  }

  if (!user) {
    return (
      <main className="access-page">
        <div className="access-panel"><Link className="brand" href="/"><img src="/zekor-symbol.png" alt="" /><span>Zekor</span></Link><LockKeyhole size={30} /><h1>Your workspace is private.</h1><p>Log in to manage listings, conversations, verification, and profile details.</p><button className="button button--primary" type="button" onClick={() => setAuthOpen(true)}>Log in to continue <ArrowRight size={17} /></button><Link href="/">Return to marketplace</Link></div>
        <AuthModal open={authOpen} initialMode="login" onClose={() => setAuthOpen(false)} onAuthenticated={(current) => setUser(current)} />
      </main>
    );
  }

  return (
    <main className="workspace-page">
      <aside className="workspace-sidebar">
        <Link className="brand workspace-brand" href="/"><img src="/zekor-symbol.png" alt="" /><span>Zekor</span></Link>
        <div className="workspace-user"><span className="avatar">{initials(user.display_name)}</span><div><strong>{user.display_name}</strong><small>{ROLE_LABELS[user.role]}</small></div></div>
        <nav className="workspace-nav" aria-label="Workspace">
          <p>Workspace</p>
          {VIEWS.map(({ id, label, icon: Icon }) => <button className={view === id ? "is-active" : ""} type="button" key={id} onClick={() => setView(id)}><Icon size={18} /><span>{label}</span>{id === "messages" && metrics.unread_enquiries > 0 && <em>{metrics.unread_enquiries}</em>}</button>)}
          {user.is_admin && <><p>Administration</p><Link href="/admin"><UserRoundCog size={18} /><span>Admin dashboard</span></Link></>}
        </nav>
        <div className="workspace-sidebar__bottom"><Link href="/"><ArrowLeft size={18} /> Marketplace</Link><button type="button" onClick={signOut}><LogOut size={18} /> Sign out</button></div>
      </aside>

      <div className="workspace-main">
        <header className="workspace-topbar">
          <div><p>{formatDate(new Date())}</p><h1>{VIEWS.find((item) => item.id === view)?.label || "Review queue"}</h1></div>
          <div className="workspace-topbar__actions"><StatusBadge status={user.verification_status} />{user.verification_status === "verified" && <button className="button button--primary" type="button" onClick={() => setListingModal({})}><Plus size={17} /> New listing</button>}</div>
        </header>

        <nav className="workspace-mobile-nav" aria-label="Workspace sections">{VIEWS.map(({ id, label, icon: Icon }) => <button className={view === id ? "is-active" : ""} type="button" key={id} onClick={() => setView(id)}><Icon size={18} /><span>{label}</span></button>)}</nav>

        <div className="workspace-content">
          {loading && <div className="workspace-progress" />}

          {view === "overview" && (
            <div className="overview-view">
              <section className="welcome-band"><div><p className="eyebrow"><span /> Welcome back</p><h2>{user.display_name}, keep the momentum going.</h2><p>{user.verification_status === "verified" ? "Your screened profile is active across Zekor." : "Complete identity screening to publish listings and contact members."}</p></div><div className="welcome-mark"><ShieldCheck size={42} /><span>{user.verification_status === "verified" ? "Screened member" : "Screening required"}</span></div></section>
              <section className="metric-grid"><div><span><ListChecks size={19} /></span><small>All listings</small><strong>{metrics.total_listings || 0}</strong></div><div><span><CheckCircle2 size={19} /></span><small>Live listings</small><strong>{metrics.published_listings || 0}</strong></div><div><span><MessageSquareText size={19} /></span><small>Conversations</small><strong>{metrics.conversations || 0}</strong></div><div><span><BriefcaseBusiness size={19} /></span><small>Received enquiries</small><strong>{metrics.received_enquiries || 0}</strong></div></section>
              <div className="overview-grid">
                <section className="workspace-section"><div className="workspace-section__head"><div><p className="kicker">Recent activity</p><h2>Conversations</h2></div><button type="button" onClick={() => setView("messages")}>View all <ArrowRight size={16} /></button></div>{data.inquiries.length ? <div className="activity-list">{data.inquiries.slice(0, 4).map((item) => <button type="button" key={item.id} onClick={() => { setSelectedInquiry(item.id); setView("messages"); }}><span className="avatar avatar--small">{initials(item.other_name)}</span><span><strong>{item.other_name}</strong><small>{item.listing_title}</small></span><em>{item.direction}</em></button>)}</div> : <Empty icon={MessageSquareText} title="No conversations yet" copy="Enquiries you send or receive will appear here." />}</section>
                <section className="workspace-section"><div className="workspace-section__head"><div><p className="kicker">Account readiness</p><h2>Profile checklist</h2></div></div><div className="checklist"><div className="is-done"><Check size={16} /><span><strong>Account created</strong><small>Your basic profile is active.</small></span></div><div className={user.verification_status === "verified" ? "is-done" : ""}><Check size={16} /><span><strong>Identity screening</strong><small>{user.verification_status === "verified" ? "Approved and visible on listings." : "Required for marketplace actions."}</small></span></div><div className={metrics.total_listings > 0 ? "is-done" : ""}><Check size={16} /><span><strong>First listing</strong><small>Share what you offer or need.</small></span></div></div>{user.verification_status !== "verified" && <button className="button button--ink button--full" type="button" onClick={() => setView("verification")}>Continue verification</button>}</section>
              </div>
            </div>
          )}

          {view === "listings" && (
            <section className="workspace-section workspace-section--full"><div className="workspace-section__head"><div><p className="kicker">Your marketplace activity</p><h2>Listings</h2><p>Publish, edit, pause, or close your opportunities.</p></div>{user.verification_status === "verified" && <button className="button button--primary" type="button" onClick={() => setListingModal({})}><Plus size={17} /> New listing</button>}</div>{data.listings.length ? <div className="listing-table">{data.listings.map((listing) => <article key={listing.id}><div className={`table-kind table-kind--${listing.kind}`}>{KIND_LABELS[listing.kind]}</div><div className="table-title"><strong>{listing.title}</strong><small><MapPin size={13} /> {listing.city} / {listing.price_label}</small></div><StatusBadge status={listing.status} /><div className="table-date"><small>Created</small><span>{formatDate(listing.created_at)}</span></div><div className="table-actions"><button className="icon-button" type="button" title="Edit listing" aria-label="Edit listing" onClick={() => openEdit(listing)} disabled={busy}><Pencil size={17} /></button><select aria-label={`Change status for ${listing.title}`} value={listing.status} onChange={(event) => changeListingStatus(listing, event.target.value)} disabled={busy}><option value="published">Published</option><option value="paused">Paused</option><option value="closed">Closed</option></select></div></article>)}</div> : <Empty icon={Store} title="Share your first opportunity" copy={user.verification_status === "verified" ? "Create a listing for a service, job, product, partnership, or investment enquiry." : "Identity screening is required before you can publish."} action={<button className="button button--primary" type="button" onClick={() => user.verification_status === "verified" ? setListingModal({}) : setView("verification")}>{user.verification_status === "verified" ? "Create listing" : "Start verification"}</button>} />}</section>
          )}

          {view === "messages" && (
            <section className="messages-layout"><div className="thread-list"><div className="thread-list__head"><h2>Messages</h2><span>{data.inquiries.length} conversations</span></div>{data.inquiries.length ? data.inquiries.map((item) => <button className={selectedInquiry === item.id ? "is-active" : ""} type="button" key={item.id} onClick={() => setSelectedInquiry(item.id)}><span className="avatar avatar--small">{initials(item.other_name)}</span><span><strong>{item.other_name}</strong><small>{item.listing_title}</small><em>{item.opening_message}</em></span><StatusBadge status={item.status} /></button>) : <Empty icon={MessageSquareText} title="No messages" copy="Your Zekor conversations will appear here." />}</div><div className="conversation-panel">{activeInquiry ? <><header><span className="avatar">{initials(activeInquiry.other_name)}</span><div><h2>{activeInquiry.other_name}</h2><p>{activeInquiry.listing_title}</p></div><StatusBadge status={activeInquiry.status} /></header><div className="message-stream">{activeInquiry.messages.map((message) => <div className={`message-bubble${message.author_id === user.id ? " is-mine" : ""}`} key={message.id}><p>{message.body}</p><small>{formatDate(message.sent_at)}</small></div>)}</div><form className="reply-box" onSubmit={sendReply}><textarea value={reply} onChange={(event) => setReply(event.target.value)} minLength="2" maxLength="1200" rows="2" placeholder="Write a reply..." required /><button className="icon-button icon-button--send" type="submit" disabled={busy} aria-label="Send reply" title="Send reply"><Send size={18} /></button></form></> : <Empty icon={MessageSquareText} title="Choose a conversation" copy="Select a message thread to read and reply." />}</div></section>
          )}

          {view === "verification" && (
            <section className="verification-layout"><div className="verification-copy"><p className="eyebrow eyebrow--dark"><span /> Member screening</p><h2>One review. A more trusted network.</h2><p>Zekor uses a manual identity review before members can publish or contact one another. Your documents are encrypted at rest and are available only to authorized reviewers.</p><div className="verification-points"><div><ShieldCheck size={19} /><span><strong>Private document handling</strong><small>PDF, JPEG, and PNG files are encrypted before storage.</small></span></div><div><FileCheck2 size={19} /><span><strong>Human review</strong><small>A reviewer compares your details and submitted evidence.</small></span></div><div><BadgeCheck size={19} /><span><strong>Visible trust signal</strong><small>Approved profiles receive a screened-member badge.</small></span></div></div></div><div className="verification-form-panel"><div className="verification-status"><span>Current status</span><StatusBadge status={verification?.verificationStatus || user.verification_status} /></div>{(verification?.verificationStatus || user.verification_status) === "verified" ? <div className="verification-result verification-result--success"><BadgeCheck size={34} /><h3>Your profile is screened.</h3><p>You can publish opportunities and contact members across Zekor.</p></div> : (verification?.verificationStatus || user.verification_status) === "pending" ? <div className="verification-result"><FileCheck2 size={34} /><h3>Your review is in progress.</h3><p>You can continue browsing while a Zekor reviewer checks your submission.</p></div> : <form className="form-stack" onSubmit={submitVerification}><label className="field-group"><span>Full legal name</span><input name="legalName" minLength="3" maxLength="120" required /></label><div className="form-grid"><label className="field-group"><span>Date of birth</span><input name="dateOfBirth" type="date" required /></label><label className="field-group"><span>Identity document</span><select name="idType" defaultValue="national_id">{Object.entries(ID_TYPE_LABELS).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label></div><div className="form-grid"><label className="field-group"><span>Last 4 digits of ID</span><input name="idLast4" inputMode="numeric" pattern="[0-9]{4}" maxLength="4" required /></label><label className="field-group"><span>Address</span><input name="address" minLength="8" maxLength="240" required /></label></div><label className="field-group"><span>Document files</span><input name="files" type="file" accept="application/pdf,image/jpeg,image/png" multiple required /><small>Upload one or two clear files, up to 5 MB each.</small></label>{verification?.request?.reviewer_note && <div className="form-alert form-alert--error">Previous review note: {verification.request.reviewer_note}</div>}<button className="button button--primary button--full" type="submit" disabled={busy}>{busy ? "Submitting securely..." : "Submit for review"}</button></form>}</div></section>
          )}

          {view === "profile" && (
            <section className="profile-layout"><div className="profile-summary"><span className="avatar avatar--large">{initials(user.display_name)}</span><h2>{user.display_name}</h2><p>{ROLE_LABELS[user.role]}</p><StatusBadge status={user.verification_status} /><div><span>Member since</span><strong>{formatDate(user.created_at)}</strong></div><div><span>Email</span><strong>{user.email}</strong></div></div><form className="workspace-section form-stack" onSubmit={saveProfile}><div className="workspace-section__head"><div><p className="kicker">Public profile</p><h2>Profile details</h2><p>Keep your marketplace identity clear and current.</p></div></div><label className="field-group"><span>Name or business name</span><input name="displayName" defaultValue={user.display_name} minLength="2" maxLength="80" required /></label><div className="form-grid"><label className="field-group"><span>Role</span><select name="role" defaultValue={user.role}>{Object.entries(ROLE_LABELS).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label><label className="field-group"><span>City</span><input name="city" defaultValue={user.city || ""} minLength="2" maxLength="80" required /></label></div><label className="field-group"><span>Phone</span><input name="phone" defaultValue={user.phone || ""} type="tel" maxLength="30" placeholder="Optional" /></label><label className="field-group"><span>About you</span><textarea name="bio" defaultValue={user.bio || ""} maxLength="600" rows="6" placeholder="Share your experience, business, or what you are looking for." /></label><button className="button button--primary" type="submit" disabled={busy}><Settings2 size={17} /> {busy ? "Saving..." : "Save profile"}</button></form></section>
          )}

          {view === "security" && (
            <section className="security-layout"><div className="security-account"><KeyRound size={28} /><p className="kicker">Account access</p><h2>Security and account</h2><p>Your email is used to sign in and account sessions are kept in a secure, HTTP-only cookie.</p><dl><div><dt>Email address</dt><dd>{user.email}</dd></div><div><dt>Account type</dt><dd>{user.admin_role === "member" ? "Member" : user.admin_role.replace("_", " ")}</dd></div><div><dt>Verification</dt><dd>{user.verification_status}</dd></div><div><dt>Created</dt><dd>{formatDate(user.created_at)}</dd></div></dl></div><form className="workspace-section form-stack" onSubmit={savePassword}><div className="workspace-section__head"><div><p className="kicker">Password</p><h2>Change password</h2><p>Use at least 10 characters and keep it unique to Zekor.</p></div></div><label className="field-group"><span>Current password</span><input name="currentPassword" type="password" autoComplete="current-password" maxLength="128" required /></label><label className="field-group"><span>New password</span><input name="newPassword" type="password" autoComplete="new-password" minLength="10" maxLength="128" required /></label><button className="button button--primary" type="submit" disabled={busy}><KeyRound size={17} /> {busy ? "Updating..." : "Update password"}</button></form></section>
          )}

          {view === "admin" && user.is_admin && (
            <section className="workspace-section workspace-section--full"><div className="workspace-section__head"><div><p className="kicker">Administration</p><h2>Verification review queue</h2><p>Review identity evidence carefully and record a useful reason for every rejection.</p></div><button className="button button--quiet" type="button" onClick={loadReviews}>Refresh</button></div>{reviews.length ? <div className="review-list">{reviews.map((review) => <article className="review-item" key={review.id}><div className="review-item__identity"><span className="avatar">{initials(review.legal_name)}</span><div><h3>{review.legal_name}</h3><p>{review.email} / {review.city || "No city"}</p><small>Submitted {formatDate(review.submitted_at)}</small></div></div><dl><div><dt>ID type</dt><dd>{ID_TYPE_LABELS[review.id_type]}</dd></div><div><dt>ID ending</dt><dd>{review.id_number_last4}</dd></div><div><dt>Date of birth</dt><dd>{String(review.date_of_birth).slice(0, 10)}</dd></div><div><dt>Address</dt><dd>{review.address}</dd></div></dl><div className="review-documents">{review.documents.map((document) => <a className="button button--quiet" href={`/api/admin/reviews/${review.id}/documents/${document.id}`} target="_blank" rel="noreferrer" key={document.id}><FileCheck2 size={16} /> {document.name}</a>)}</div><label className="field-group"><span>Reviewer note</span><textarea rows="3" value={reviewNotes[review.id] || ""} onChange={(event) => setReviewNotes({ ...reviewNotes, [review.id]: event.target.value })} placeholder="Required when rejecting; optional approval note" maxLength="500" /></label><div className="review-actions"><button className="button button--quiet button--danger" type="button" disabled={busy} onClick={() => decideReview(review.id, "rejected")}>Reject</button><button className="button button--primary" type="button" disabled={busy} onClick={() => decideReview(review.id, "approved")}><Check size={17} /> Approve profile</button></div></article>)}</div> : <Empty icon={BadgeCheck} title="The queue is clear" copy="There are no pending identity reviews right now." />}</section>
          )}
        </div>
      </div>

      <Modal open={listingModal !== null} onClose={() => setListingModal(null)} title={listingModal?.id ? "Edit listing" : "Create a listing"} eyebrow="Marketplace publisher" wide>
        {user.verification_status === "verified" ? <ListingForm listing={listingModal} onSubmit={saveListing} busy={busy} submitLabel={listingModal?.id ? "Save changes" : "Publish listing"} /> : <div className="verification-result"><ShieldCheck size={34} /><h3>Screening required</h3><p>Complete identity screening before publishing to the marketplace.</p><button className="button button--primary" type="button" onClick={() => { setListingModal(null); setView("verification"); }}>Start verification</button></div>}
      </Modal>
      <Notice notice={notice} onClose={() => setNotice(null)} />
    </main>
  );
}
