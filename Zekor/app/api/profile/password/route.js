import { z } from "zod";
import { db } from "../../../../lib/db.js";
import { hashPassword, requireUser, verifyPassword } from "../../../../lib/auth.js";
import { ensureSameOrigin, errorResponse, json, readJson } from "../../../../lib/http.js";

export const runtime = "nodejs";
const schema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: z.string().min(10).max(128),
}).strict();

export async function PATCH(request) {
  try {
    ensureSameOrigin(request);
    const user = await requireUser();
    const input = schema.parse(await readJson(request));
    if (input.currentPassword === input.newPassword) {
      return json({ error: "Choose a new password that is different from the current one." }, 400);
    }
    const current = await db.query("SELECT password_hash FROM users WHERE id=$1", [user.id]);
    if (!current.rows[0] || !await verifyPassword(input.currentPassword, current.rows[0].password_hash)) {
      return json({ error: "Current password is incorrect." }, 400);
    }
    const passwordHash = await hashPassword(input.newPassword);
    await db.query("UPDATE users SET password_hash=$2 WHERE id=$1", [user.id, passwordHash]);
    await db.query(
      `INSERT INTO audit_events (actor_id,event_type,subject_id,details) VALUES ($1,'account.password_changed',$1,'{}'::jsonb)`,
      [user.id],
    );
    return json({ ok: true });
  } catch (error) {
    if (error?.name === "ZodError") return json({ error: "The new password must contain at least 10 characters." }, 400);
    return errorResponse(error);
  }
}
