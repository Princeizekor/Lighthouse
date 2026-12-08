import { z } from "zod";
import { db } from "../../../lib/db.js";
import { requireUser } from "../../../lib/auth.js";
import { ensureSameOrigin, errorResponse, json, readJson } from "../../../lib/http.js";

export const runtime = "nodejs";

const schema = z.object({
  displayName: z.string().trim().min(2).max(80),
  role: z.enum(["customer", "provider", "job_seeker", "employer", "seller", "investor", "business"]),
  city: z.string().trim().min(2).max(80),
  phone: z.string().trim().max(30).default(""),
  bio: z.string().trim().max(600).default(""),
}).strict();

export async function PATCH(request) {
  try {
    ensureSameOrigin(request);
    const current = await requireUser();
    const input = schema.parse(await readJson(request));
    const result = await db.query(
      `UPDATE users SET display_name=$2,role=$3,city=$4,phone=$5,bio=$6 WHERE id=$1
       RETURNING id,email,display_name,phone,city,role,bio,verification_status,is_admin,admin_role,created_at`,
      [current.id, input.displayName, input.role, input.city, input.phone || null, input.bio]
    );
    return json({ user: result.rows[0] });
  } catch (error) {
    if (error?.name === "ZodError") return json({ error: error.issues[0]?.message || "Check your profile details." }, 400);
    return errorResponse(error);
  }
}
