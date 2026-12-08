import { db } from "../../../../lib/db.js";
import { requireAdmin } from "../../../../lib/auth.js";
import { errorResponse, json } from "../../../../lib/http.js";

export const runtime = "nodejs";

export async function GET(request) {
  try {
    await requireAdmin();
    const search = new URL(request.url).searchParams.get("q")?.trim().slice(0, 80) || "";
    const values = [];
    const where = [];
    if (search) {
      values.push(`%${search}%`);
      where.push(`(email ILIKE $1 OR display_name ILIKE $1 OR city ILIKE $1)`);
    }
    const result = await db.query(
      `SELECT id,email,display_name,phone,city,role,bio,verification_status,is_admin,admin_role,created_at,
              (SELECT COUNT(*)::int FROM listings WHERE owner_id=users.id) AS listing_count,
              (SELECT COUNT(*)::int FROM inquiries WHERE sender_id=users.id) AS enquiry_count
       FROM users ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
       ORDER BY created_at DESC LIMIT 200`,
      values,
    );
    return json({ users: result.rows });
  } catch (error) {
    return errorResponse(error);
  }
}
