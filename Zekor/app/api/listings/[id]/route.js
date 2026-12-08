import { z } from "zod";
import { db } from "../../../../lib/db.js";
import { getCurrentUser, requireUser } from "../../../../lib/auth.js";
import { ensureSameOrigin, errorResponse, json, readJson } from "../../../../lib/http.js";

export const runtime = "nodejs";
const updateSchema = z.object({
  kind: z.enum(["service", "job", "product", "business", "investment"]).optional(),
  title: z.string().trim().min(5).max(100).optional(),
  category: z.string().trim().min(2).max(60).optional(),
  summary: z.string().trim().min(15).max(180).optional(),
  description: z.string().trim().min(30).max(3000).optional(),
  city: z.string().trim().min(2).max(80).optional(),
  priceLabel: z.string().trim().min(2).max(80).optional(),
  status: z.enum(["published", "paused", "closed"]).optional(),
}).strict().refine((value) => Object.keys(value).length > 0, "Add at least one change.");

export async function GET(_request, context) {
  try {
    const { id } = await context.params;
    const result = await db.query(
      `SELECT l.id,l.kind,l.title,l.category,l.summary,l.description,l.city,l.price_label,l.status,l.created_at,
              u.id AS owner_id,u.display_name AS owner_name,u.role AS owner_role,u.bio AS owner_bio,
              u.verification_status
       FROM listings l JOIN users u ON u.id=l.owner_id
       WHERE l.id=$1`, [id]
    );
    const listing = result.rows[0];
    if (!listing) return json({ error: "Listing not found." }, 404);
    if (listing.status !== "published" || listing.verification_status !== "verified") {
      const user = await getCurrentUser();
      if (!user || user.id !== listing.owner_id) return json({ error: "Listing not found." }, 404);
    }
    return json({ listing });
  } catch (error) { return errorResponse(error); }
}

export async function PATCH(request, context) {
  try {
    ensureSameOrigin(request);
    const user = await requireUser();
    const { id } = await context.params;
    const input = updateSchema.parse(await readJson(request));
    if (input.status === "published" && user.verification_status !== "verified") {
      return json({ error: "Complete identity screening before publishing a listing." }, 403);
    }
    const columns = {
      kind: "kind",
      title: "title",
      category: "category",
      summary: "summary",
      description: "description",
      city: "city",
      priceLabel: "price_label",
      status: "status",
    };
    const entries = Object.entries(input);
    const values = entries.map(([, value]) => value);
    values.push(id, user.id);
    const set = entries.map(([key], index) => `${columns[key]}=$${index + 1}`).join(",");
    const result = await db.query(
      `UPDATE listings SET ${set} WHERE id=$${values.length - 1} AND owner_id=$${values.length}
       RETURNING id,kind,title,category,summary,description,city,price_label,status,created_at`,
      values
    );
    if (!result.rows[0]) return json({ error: "Listing not found or you do not own it." }, 404);
    return json({ listing: result.rows[0] });
  } catch (error) {
    if (error?.name === "ZodError") return json({ error: error.issues[0]?.message || "Check the listing fields." }, 400);
    return errorResponse(error);
  }
}
