"use client";

import Link from "next/link";
import { Menu, ShieldCheck, X } from "lucide-react";
import { useState } from "react";

export default function SiteHeader({ user, onAuth, onSignOut, compact = false }) {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <header className={`site-header${compact ? " site-header--compact" : ""}`}>
      <div className="shell header-inner">
        <Link className="brand" href="/" aria-label="Zekor home">
          <img src="/zekor-symbol.png" alt="" />
          <span>Zekor</span>
        </Link>
        <nav className={`main-nav${menuOpen ? " main-nav--open" : ""}`} aria-label="Main navigation">
          <Link href="/#marketplace" onClick={() => setMenuOpen(false)}>Marketplace</Link>
          <Link href="/#how-it-works" onClick={() => setMenuOpen(false)}>How it works</Link>
          <Link href="/#trust" onClick={() => setMenuOpen(false)}>Trust &amp; safety</Link>
          {user && <Link href="/dashboard" onClick={() => setMenuOpen(false)}>Workspace</Link>}
        </nav>
        <div className="header-actions">
          {user ? (
            <>
              <Link className="user-chip" href="/dashboard">
                <span className={`status-dot status-dot--${user.verification_status}`} />
                <span>{user.display_name?.split(" ")[0]}</span>
              </Link>
              <button className="button button--quiet header-signout" type="button" onClick={onSignOut}>Sign out</button>
            </>
          ) : (
            <>
              <button className="button button--quiet header-login" type="button" onClick={() => onAuth("login")}>Log in</button>
              <button className="button button--primary" type="button" onClick={() => onAuth("register")}>
                <ShieldCheck size={17} /> Join Zekor
              </button>
            </>
          )}
          <button className="icon-button menu-toggle" type="button" aria-label="Toggle menu" onClick={() => setMenuOpen((value) => !value)}>
            {menuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
      </div>
    </header>
  );
}
