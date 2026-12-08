"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BriefcaseBusiness,
  Building2,
  Check,
  ChevronRight,
  CircleDollarSign,
  Clock3,
  Handshake,
  HeartHandshake,
  MapPin,
  Package,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  Users,
  Wrench,
} from "lucide-react";
import AuthModal from "./AuthModal";
import Modal from "./Modal";
import Notice from "./Notice";
import SiteHeader from "./SiteHeader";
import { api } from "../lib/client-api";
import { CATEGORIES, KIND_LABELS, ROLE_LABELS, formatDate, initials } from "../lib/catalog";
import { DEMO_LISTINGS } from "../lib/demo-data";

const KIND_ICONS = {
  service: Wrench,
  job: BriefcaseBusiness,
  product: Package,
  business: Building2,
  investment: CircleDollarSign,
};

function CategoryIcon({ kind, size = 22 }) {
  const Icon = KIND_ICONS[kind] || Sparkles;
  return <Icon size={size} />;
}

function ListingCard({ listing, onOpen }) {
  return (
    <button className={`listing-card listing-card--${listing.kind}`} type="button" onClick={() => onOpen(listing)}>
      <div className="listing-card__top">
        <span className="kind-icon"><CategoryIcon kind={listing.kind} /></span>
        <span className="listing-kind">{KIND_LABELS[listing.kind] || listing.kind}</span>
        <ChevronRight className="listing-card__arrow" size={19} />
      </div>
      <div className="listing-card__body">
        <p className="listing-category">{listing.category}</p>
        <h3>{listing.title}</h3>
        <p className="listing-summary">{listing.summary}</p>
      </div>
      <div className="listing-card__footer">
        <div className="member-line">
          <span className="avatar avatar--small">{initials(listing.owner_name)}</span>
          <span><strong>{listing.owner_name}</strong><small><ShieldCheck size={12} /> Screened member</small></span>
        </div>
        <div className="listing-price"><strong>{listing.price_label}</strong><small><MapPin size={12} /> {listing.city}</small></div>
      </div>
    </button>
  );
}

export default function MarketplaceApp() {
  const [user, setUser] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState("register");
  const [listings, setListings] = useState(DEMO_LISTINGS);
  const [loadingListings, setLoadingListings] = useState(true);
  const [selected, setSelected] = useState(null);
  const [query, setQuery] = useState({ q: "", city: "", kind: "all" });
  const [draft, setDraft] = useState({ q: "", city: "", kind: "all" });
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    api("/api/auth/me").then(({ user: current }) => setUser(current)).catch(() => {});
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (query.q) params.set("q", query.q);
    if (query.city) params.set("city", query.city);
    if (query.kind !== "all") params.set("kind", query.kind);
    setLoadingListings(true);
    api(`/api/listings?${params.toString()}`)
      .then(({ listings: results }) => setListings(results.length ? results : []))
      .catch(() => setListings(DEMO_LISTINGS.filter((item) => query.kind === "all" || item.kind === query.kind)))
      .finally(() => setLoadingListings(false));
  }, [query]);

  const visibleListings = useMemo(() => {
    if (!listings.length) return [];
    return listings.slice(0, 9);
  }, [listings]);

  function openAuth(mode) {
    setAuthMode(mode);
    setAuthOpen(true);
  }

  async function signOut() {
    await api("/api/auth/logout", { method: "POST", body: "{}" }).catch(() => {});
    setUser(null);
    setNotice({ type: "success", text: "You have been signed out." });
  }

  async function openListing(listing) {
    setSelected(listing);
    setMessage("");
    if (String(listing.id).startsWith("demo-")) return;
    try {
      const { listing: details } = await api(`/api/listings/${listing.id}`);
      setSelected(details);
    } catch (error) {
      setNotice({ type: "error", text: error.message });
    }
  }

  function submitSearch(event) {
    event.preventDefault();
    setQuery(draft);
    document.getElementById("marketplace")?.scrollIntoView({ behavior: "smooth" });
  }

  function chooseCategory(kind) {
    const next = { ...draft, kind };
    setDraft(next);
    setQuery(next);
    document.getElementById("marketplace")?.scrollIntoView({ behavior: "smooth" });
  }

  async function sendInquiry(event) {
    event.preventDefault();
    if (!user) {
      setSelected(null);
      openAuth("login");
      return;
    }
    if (user.verification_status !== "verified") {
      window.location.href = "/dashboard?view=verification";
      return;
    }
    setBusy(true);
    try {
      await api(`/api/listings/${selected.id}/inquiries`, {
        method: "POST",
        body: JSON.stringify({ message }),
      });
      setSelected(null);
      setMessage("");
      setNotice({ type: "success", text: "Your enquiry was sent. Continue the conversation in your workspace." });
    } catch (error) {
      setNotice({ type: "error", text: error.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <main>
      <SiteHeader user={user} onAuth={openAuth} onSignOut={signOut} />

      <section className="hero" id="top">
        <div className="hero__image" aria-hidden="true" />
        <div className="hero__wash" />
        <div className="shell hero__content">
          <p className="eyebrow"><span /> Nigeria's screened opportunity marketplace</p>
          <h1>Zekor</h1>
          <p className="hero__lead">Find reliable people, practical work, quality products, and serious business opportunities in one trusted place.</p>
          <div className="hero__actions">
            <a className="button button--primary button--large" href="#marketplace"><Search size={19} /> Explore marketplace</a>
            <button className="button button--light button--large" type="button" onClick={() => openAuth("register")}>Join the network</button>
          </div>
          <div className="hero__proof" aria-label="Marketplace benefits">
            <span><Check size={15} /> Human-reviewed profiles</span>
            <span><Check size={15} /> Direct conversations</span>
            <span><Check size={15} /> No hidden transaction fees</span>
          </div>
        </div>
      </section>

      <section className="search-band" aria-label="Search marketplace">
        <form className="shell search-tool" onSubmit={submitSearch}>
          <label><span>What do you need?</span><div><Search size={18} /><input value={draft.q} onChange={(event) => setDraft({ ...draft, q: event.target.value })} placeholder="Plumber, customer support, leather bag..." /></div></label>
          <label><span>Opportunity</span><select value={draft.kind} onChange={(event) => setDraft({ ...draft, kind: event.target.value })}><option value="all">Everything</option>{Object.entries(KIND_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <label><span>Location</span><div><MapPin size={18} /><input value={draft.city} onChange={(event) => setDraft({ ...draft, city: event.target.value })} placeholder="City or area" /></div></label>
          <button className="button button--ink search-submit" type="submit"><Search size={18} /> Search</button>
        </form>
      </section>

      <section className="section section--categories">
        <div className="shell">
          <div className="section-heading section-heading--split">
            <div><p className="eyebrow eyebrow--dark"><span /> Start with a category</p><h2>One network. More ways to move forward.</h2></div>
            <p>Zekor brings everyday needs and meaningful opportunities together, so trust follows you from one conversation to the next.</p>
          </div>
          <div className="category-grid">
            {CATEGORIES.map((category) => (
              <button className={`category-tile category-tile--${category.kind}`} type="button" key={category.kind} onClick={() => chooseCategory(category.kind)}>
                <span className="category-tile__icon"><CategoryIcon kind={category.kind} size={25} /></span>
                <span><strong>{category.label}</strong><small>{category.description}</small></span>
                <ChevronRight size={20} />
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="section marketplace-section" id="marketplace">
        <div className="shell">
          <div className="section-heading section-heading--split marketplace-heading">
            <div><p className="eyebrow eyebrow--dark"><span /> Fresh opportunities</p><h2>{query.kind === "all" ? "Explore the marketplace" : KIND_LABELS[query.kind]}</h2></div>
            <div className="filter-pills" aria-label="Filter marketplace">
              <button className={query.kind === "all" ? "is-active" : ""} type="button" onClick={() => chooseCategory("all")}>All</button>
              {Object.entries(KIND_LABELS).map(([value, label]) => <button className={query.kind === value ? "is-active" : ""} type="button" key={value} onClick={() => chooseCategory(value)}>{label}</button>)}
            </div>
          </div>
          {loadingListings ? (
            <div className="listing-grid" aria-label="Loading listings">{[1, 2, 3].map((item) => <div className="listing-skeleton" key={item} />)}</div>
          ) : visibleListings.length ? (
            <div className="listing-grid">{visibleListings.map((listing) => <ListingCard key={listing.id} listing={listing} onOpen={openListing} />)}</div>
          ) : (
            <div className="empty-state"><Search size={28} /><h3>No matches yet</h3><p>Try a broader keyword or clear one of the filters.</p><button className="button button--ink" type="button" onClick={() => { const clean = { q: "", city: "", kind: "all" }; setDraft(clean); setQuery(clean); }}>Clear filters</button></div>
          )}
        </div>
      </section>

      <section className="how-section" id="how-it-works">
        <div className="shell how-layout">
          <div className="how-intro">
            <p className="eyebrow"><span /> How Zekor works</p>
            <h2>Real profiles make better beginnings.</h2>
            <p>Browse openly. Create your profile when you are ready, complete identity screening once, and use that trusted profile across the marketplace.</p>
            <button className="button button--primary" type="button" onClick={() => openAuth("register")}>Create your profile <ArrowRight size={17} /></button>
          </div>
          <ol className="process-list">
            <li><span><Users size={22} /></span><div><small>Build your profile</small><h3>Tell the network who you are</h3><p>Join as an individual, professional, employer, seller, investor, or business.</p></div></li>
            <li><span><ShieldCheck size={22} /></span><div><small>Complete screening</small><h3>Earn your screened badge</h3><p>A Zekor reviewer checks submitted identity details and documents before approval.</p></div></li>
            <li><span><Handshake size={22} /></span><div><small>Start conversations</small><h3>Connect directly</h3><p>Publish opportunities, send enquiries, and keep the full conversation in your workspace.</p></div></li>
          </ol>
        </div>
      </section>

      <section className="trust-section" id="trust">
        <div className="shell trust-layout">
          <div className="trust-copy">
            <p className="eyebrow eyebrow--dark"><span /> Trust is infrastructure</p>
            <h2>Built for serious conversations, not blind clicks.</h2>
            <p>Zekor makes identity screening visible, keeps sensitive documents private, and gives every member a clear place to manage their activity.</p>
            <div className="trust-stats"><div><strong>1 profile</strong><span>Across every category</span></div><div><strong>Direct</strong><span>Member-to-member contact</span></div><div><strong>Manual</strong><span>Human identity review</span></div></div>
          </div>
          <div className="trust-features">
            <div><ShieldCheck size={22} /><span><strong>Screened membership</strong><small>Publishing and messaging unlock only after review.</small></span></div>
            <div><HeartHandshake size={22} /><span><strong>Clear expectations</strong><small>Listings show the person, location, category, and terms upfront.</small></span></div>
            <div><Clock3 size={22} /><span><strong>Conversation history</strong><small>Enquiries and replies stay organized in one private thread.</small></span></div>
            <div><Star size={22} /><span><strong>Responsible discovery</strong><small>Investment opportunities remain enquiries, not transactions or promises.</small></span></div>
          </div>
        </div>
      </section>

      <section className="cta-section">
        <div className="shell cta-inner">
          <div><p className="eyebrow"><span /> Your next connection starts here</p><h2>Bring what you need. Bring what you can do.</h2></div>
          <div><button className="button button--primary button--large" type="button" onClick={() => openAuth("register")}>Join Zekor <ArrowRight size={18} /></button><small>Free to create an account and browse.</small></div>
        </div>
      </section>

      <footer className="site-footer">
        <div className="shell footer-main"><Link className="brand brand--footer" href="/"><img src="/zekor-symbol.png" alt="" /><span>Zekor</span></Link><p>A screened marketplace for services, work, products, and opportunity across Nigeria.</p><div className="footer-links"><a href="#marketplace">Marketplace</a><a href="#how-it-works">How it works</a><a href="#trust">Trust &amp; safety</a><Link href="/dashboard">Workspace</Link><Link href="/admin/login">Admin sign in</Link></div></div>
        <div className="shell footer-bottom"><span>Copyright {new Date().getFullYear()} Zekor.</span><span>Investment listings are discovery enquiries only. Always do your own due diligence.</span></div>
      </footer>

      <AuthModal open={authOpen} initialMode={authMode} onClose={() => setAuthOpen(false)} onAuthenticated={(nextUser) => { setUser(nextUser); window.location.href = "/dashboard?view=overview"; }} />

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={selected?.title || "Listing details"} eyebrow={selected ? `${KIND_LABELS[selected.kind]} / ${selected.category}` : ""} wide>
        {selected && (
          <div className="listing-detail">
            <div className="listing-detail__main">
              <div className="detail-meta"><span><MapPin size={16} /> {selected.city}</span>{selected.created_at && <span><Clock3 size={16} /> Posted {formatDate(selected.created_at)}</span>}</div>
              <p className="detail-summary">{selected.summary}</p>
              <h3>About this opportunity</h3>
              <p className="detail-description">{selected.description || selected.summary}</p>
              {selected.kind === "investment" && <div className="form-alert">This is an enquiry opportunity, not an offer or promise of returns. Complete independent legal and financial due diligence.</div>}
            </div>
            <aside className="listing-detail__aside">
              <div className="detail-price"><small>Price or terms</small><strong>{selected.price_label}</strong></div>
              <div className="detail-owner"><span className="avatar">{initials(selected.owner_name)}</span><div><strong>{selected.owner_name}</strong><small>{ROLE_LABELS[selected.owner_role] || selected.owner_role}</small><em><ShieldCheck size={14} /> Identity screened</em></div></div>
              {String(selected.id).startsWith("demo-") ? (
                <div className="form-alert">This is a sample listing. Connect PostgreSQL and run the seed script to make it live.</div>
              ) : selected.owner_id === user?.id ? (
                <Link className="button button--ink button--full" href="/dashboard?view=listings">Manage this listing</Link>
              ) : (
                <form className="form-stack" onSubmit={sendInquiry}>
                  <label className="field-group"><span>Your enquiry</span><textarea value={message} onChange={(event) => setMessage(event.target.value)} minLength="10" maxLength="1200" rows="5" placeholder="Introduce yourself and explain what you need." required /></label>
                  <button className="button button--primary button--full" type="submit" disabled={busy}>{busy ? "Sending..." : !user ? "Log in to contact" : user.verification_status !== "verified" ? "Complete screening to contact" : "Send enquiry"}</button>
                </form>
              )}
            </aside>
          </div>
        )}
      </Modal>

      <Notice notice={notice} onClose={() => setNotice(null)} />
    </main>
  );
}
