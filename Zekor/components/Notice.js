"use client";

import { AlertCircle, CheckCircle2, X } from "lucide-react";

export default function Notice({ notice, onClose }) {
  if (!notice) return null;
  const Icon = notice.type === "error" ? AlertCircle : CheckCircle2;
  return (
    <div className={`toast toast--${notice.type || "success"}`} role="status">
      <Icon size={18} />
      <span>{notice.text}</span>
      <button type="button" onClick={onClose} aria-label="Dismiss notification"><X size={16} /></button>
    </div>
  );
}
