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
      where.push(`(l.title ILIKE $1 OR l.category ILIKE $1 OR u.display_name ILIKE $1)`);
    }
    const result = await db.query(
      `SELECT l.id,l.kind,l.title,l.category,l.summary,l.city,l.price_label,l.status,l.created_at,
              u.id AS owner_id,u.display_name AS owner_name,u.email AS owner_email
       FROM listings l JOIN users u ON u.id=l.owner_id
       ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
       ORDER BY l.created_at DESC LIMIT 200`,
      values,
    );
    return json({ listings: result.rows });
  } catch (error) {
    return errorResponse(error);
  }
}
