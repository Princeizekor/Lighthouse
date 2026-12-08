import { z } from "zod";
import { db } from "../../../../../lib/db.js";
import { requireSuperAdmin } from "../../../../../lib/auth.js";
import { ensureSameOrigin, errorResponse, json, readJson } from "../../../../../lib/http.js";

export const runtime = "nodejs";
const schema = z.object({ adminRole: z.enum(["member", "admin", "super_admin"]) }).strict();

export async function PATCH(request, context) {
  try {
    ensureSameOrigin(request);
    const actor = await requireSuperAdmin();
    const { id } = await context.params;
    const input = schema.parse(await readJson(request));
    if (actor.id === id && input.adminRole !== "super_admin") {
      return json({ error: "You cannot remove your own super-admin access." }, 400);
    }
    const result = await db.query(
      `UPDATE users SET admin_role=$2,is_admin=$3 WHERE id=$1
       RETURNING id,email,display_name,role,city,verification_status,is_admin,admin_role,created_at`,
      [id, input.adminRole, input.adminRole !== "member"],
    );
    if (!result.rows[0]) return json({ error: "Account not found." }, 404);
    await db.query(
      `INSERT INTO audit_events (actor_id,event_type,subject_id,details) VALUES ($1,'account.role_changed',$2,$3)`,
      [actor.id, id, JSON.stringify({ adminRole: input.adminRole })],
    );
    return json({ user: result.rows[0] });
  } catch (error) {
    if (error?.name === "ZodError") return json({ error: "Choose a valid account role." }, 400);
    return errorResponse(error);
  }
}
