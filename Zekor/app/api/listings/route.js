import { z } from "zod";
import { db } from "../../../lib/db.js";
import { requireVerifiedUser } from "../../../lib/auth.js";
import { ensureSameOrigin, errorResponse, json, readJson } from "../../../lib/http.js";

export const runtime = "nodejs";
const allowedKinds = ["service","job","product","business","investment"];
const createSchema = z.object({
  kind: z.enum(allowedKinds),
  title: z.string().trim().min(5).max(100),
  category: z.string().trim().min(2).max(60),
  summary: z.string().trim().min(15).max(180),
  description: z.string().trim().min(30).max(3000),
  city: z.string().trim().min(2).max(80),
  priceLabel: z.string().trim().min(2).max(80).default("Contact for details"),
}).strict();

export async function GET(request) {
  try {
    const params = new URL(request.url).searchParams;
    const q = (params.get("q") || "").trim().slice(0, 80);
    const kind = allowedKinds.includes(params.get("kind")) ? params.get("kind") : null;
    const city = (params.get("city") || "").trim().slice(0, 80);
    const category = (params.get("category") || "").trim().slice(0, 60);
    const values = [];
    const where = ["l.status='published'", "u.verification_status='verified'"];
    if (q) { values.push(`%${q}%`); where.push(`(l.title ILIKE $${values.length} OR l.summary ILIKE $${values.length} OR l.category ILIKE $${values.length})`); }
    if (kind) { values.push(kind); where.push(`l.kind=$${values.length}`); }
    if (city) { values.push(`%${city}%`); where.push(`l.city ILIKE $${values.length}`); }
    if (category) { values.push(category); where.push(`l.category=$${values.length}`); }
    values.push(Math.min(60, Math.max(1, Number(params.get("limit")) || 30)));
    const result = await db.query(
      `SELECT l.id,l.kind,l.title,l.category,l.summary,l.city,l.price_label,l.created_at,
              u.display_name AS owner_name,u.role AS owner_role,u.verification_status
       FROM listings l JOIN users u ON u.id=l.owner_id
       WHERE ${where.join(" AND ")} ORDER BY l.created_at DESC LIMIT $${values.length}`,
      values
    );
    return json({ listings: result.rows });
  } catch (error) { return errorResponse(error); }
}

export async function POST(request) {
  try {
    ensureSameOrigin(request);
    const user = await requireVerifiedUser();
    const input = createSchema.parse(await readJson(request));
    const result = await db.query(
      `INSERT INTO listings (owner_id,kind,title,category,summary,description,city,price_label)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       RETURNING id,kind,title,category,summary,description,city,price_label,status,created_at`,
      [user.id,input.kind,input.title,input.category,input.summary,input.description,input.city,input.priceLabel]
    );
    return json({ listing: result.rows[0] }, 201);
  } catch (error) {
    if (error?.name === "ZodError") return json({ error: error.issues[0]?.message || "Check the listing fields." }, 400);
    return errorResponse(error);
  }
}
