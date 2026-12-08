import { z } from "zod";
import { db } from "../../../../../lib/db.js";
import { requireAdmin } from "../../../../../lib/auth.js";
import { ensureSameOrigin, errorResponse, json, readJson } from "../../../../../lib/http.js";

export const runtime = "nodejs";
const schema = z.object({ status: z.enum(["published", "paused", "closed"]) }).strict();

export async function PATCH(request, context) {
  try {
    ensureSameOrigin(request);
    const admin = await requireAdmin();
    const { id } = await context.params;
    const input = schema.parse(await readJson(request));
    const result = await db.query(
      `UPDATE listings SET status=$2 WHERE id=$1
       RETURNING id,title,status,owner_id`,
      [id, input.status],
    );
    if (!result.rows[0]) return json({ error: "Listing not found." }, 404);
    await db.query(
      `INSERT INTO audit_events (actor_id,event_type,subject_id,details) VALUES ($1,'listing.status_changed',$2,$3)`,
      [admin.id, id, JSON.stringify({ status: input.status })],
    );
    return json({ listing: result.rows[0] });
  } catch (error) {
    if (error?.name === "ZodError") return json({ error: "Choose a valid listing status." }, 400);
    return errorResponse(error);
  }
}
