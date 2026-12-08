import { z } from "zod";
import { db } from "../../../../../lib/db.js";
import { requireAdmin } from "../../../../../lib/auth.js";
import { ensureSameOrigin, errorResponse, json, readJson } from "../../../../../lib/http.js";

export const runtime = "nodejs";
const schema = z.object({ decision: z.enum(["approved","rejected"]), note: z.string().trim().max(500).default("") }).strict();

export async function PATCH(request, context) {
  try {
    ensureSameOrigin(request);
    const admin = await requireAdmin();
    const { id } = await context.params;
    const input = schema.parse(await readJson(request));
    if (input.decision === "rejected" && input.note.length < 8) return json({ error: "Add a clear reason before rejecting an application." }, 400);
    const client = await db.connect();
    try {
      await client.query("BEGIN");
      const current = await client.query(`SELECT user_id FROM verification_requests WHERE id=$1 AND status='pending' FOR UPDATE`, [id]);
      if (!current.rows[0]) { await client.query("ROLLBACK"); return json({ error: "Review not found or already completed." }, 404); }
      const userId = current.rows[0].user_id;
      await client.query(
        `UPDATE verification_requests SET status=$2,reviewer_note=$3,reviewed_by=$4,reviewed_at=NOW() WHERE id=$1`,
        [id,input.decision,input.note || null,admin.id]
      );
      await client.query(`UPDATE users SET verification_status=$2 WHERE id=$1`, [userId,input.decision === "approved" ? "verified" : "rejected"]);
      await client.query(`INSERT INTO audit_events (actor_id,event_type,subject_id,details) VALUES ($1,$2,$3,$4)`,
        [admin.id,`verification.${input.decision}`,id,JSON.stringify({ note: input.note || "" })]);
      await client.query("COMMIT");
      return json({ ok: true, status: input.decision });
    } catch (error) { await client.query("ROLLBACK"); throw error; }
    finally { client.release(); }
  } catch (error) {
    if (error?.name === "ZodError") return json({ error: error.issues[0]?.message || "Invalid decision." }, 400);
    return errorResponse(error);
  }
}
