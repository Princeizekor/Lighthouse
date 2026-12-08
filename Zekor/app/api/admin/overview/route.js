import { db } from "../../../../lib/db.js";
import { requireAdmin } from "../../../../lib/auth.js";
import { errorResponse, json } from "../../../../lib/http.js";

export const runtime = "nodejs";

export async function GET() {
  try {
    await requireAdmin();
    const [metrics, recentUsers, recentListings, audit] = await Promise.all([
      db.query(`SELECT
        (SELECT COUNT(*)::int FROM users) AS total_users,
        (SELECT COUNT(*)::int FROM users WHERE verification_status='verified') AS verified_users,
        (SELECT COUNT(*)::int FROM users WHERE admin_role IN ('admin','super_admin')) AS admin_users,
        (SELECT COUNT(*)::int FROM listings) AS total_listings,
        (SELECT COUNT(*)::int FROM listings WHERE status='published') AS published_listings,
        (SELECT COUNT(*)::int FROM inquiries) AS conversations,
        (SELECT COUNT(*)::int FROM verification_requests WHERE status='pending') AS pending_reviews`),
      db.query(`SELECT id,email,display_name,role,city,verification_status,admin_role,created_at
                FROM users ORDER BY created_at DESC LIMIT 6`),
      db.query(`SELECT l.id,l.title,l.kind,l.city,l.status,l.created_at,u.display_name AS owner_name
                FROM listings l JOIN users u ON u.id=l.owner_id
                ORDER BY l.created_at DESC LIMIT 6`),
      db.query(`SELECT a.id,a.event_type,a.subject_id,a.details,a.created_at,u.display_name AS actor_name
                FROM audit_events a LEFT JOIN users u ON u.id=a.actor_id
                ORDER BY a.created_at DESC LIMIT 12`),
    ]);
    return json({
      metrics: metrics.rows[0],
      recentUsers: recentUsers.rows,
      recentListings: recentListings.rows,
      audit: audit.rows,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
