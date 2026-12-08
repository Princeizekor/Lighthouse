"use client";

import { KIND_LABELS } from "../lib/catalog";

export default function ListingForm({ listing, onSubmit, busy, submitLabel }) {
  return (
    <form className="form-stack" onSubmit={onSubmit}>
      <div className="form-grid">
        <label className="field-group">
          <span>Opportunity type</span>
          <select name="kind" defaultValue={listing?.kind || "service"} required>
            {Object.entries(KIND_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label className="field-group">
          <span>Category</span>
          <input name="category" defaultValue={listing?.category || ""} minLength="2" maxLength="60" placeholder="e.g. Electrical, Design" required />
        </label>
      </div>
      <label className="field-group">
        <span>Title</span>
        <input name="title" defaultValue={listing?.title || ""} minLength="5" maxLength="100" placeholder="Make the opportunity easy to understand" required />
      </label>
      <label className="field-group">
        <span>Short summary</span>
        <textarea name="summary" defaultValue={listing?.summary || ""} minLength="15" maxLength="180" rows="3" required />
        <small>15 to 180 characters. This appears on marketplace cards.</small>
      </label>
      <label className="field-group">
        <span>Full details</span>
        <textarea name="description" defaultValue={listing?.description || ""} minLength="30" maxLength="3000" rows="7" required />
      </label>
      <div className="form-grid">
        <label className="field-group">
          <span>City</span>
          <input name="city" defaultValue={listing?.city || ""} minLength="2" maxLength="80" required />
        </label>
        <label className="field-group">
          <span>Price, salary, or label</span>
          <input name="priceLabel" defaultValue={listing?.price_label || "Contact for details"} minLength="2" maxLength="80" required />
        </label>
      </div>
      <button className="button button--primary button--full" type="submit" disabled={busy}>{busy ? "Saving..." : submitLabel}</button>
    </form>
  );
}
