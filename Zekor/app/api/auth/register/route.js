import { z } from "zod";
import { db } from "../../../../lib/db.js";
import { createSession, hashPassword } from "../../../../lib/auth.js";
import { ensureSameOrigin, errorResponse, json, readJson } from "../../../../lib/http.js";

export const runtime = "nodejs";
const schema = z.object({
  email: z.email().max(254),
  password: z.string().min(10).max(128),
  displayName: z.string().trim().min(2).max(80),
  role: z.enum(["customer","provider","job_seeker","employer","seller","investor","business"]),
  city: z.string().trim().min(2).max(80),
}).strict();

export async function POST(request) {
  try {
    ensureSameOrigin(request);
    const input = schema.parse(await readJson(request));
    const email = input.email.trim().toLowerCase();
    const passwordHash = await hashPassword(input.password);
    const result = await db.query(
      `INSERT INTO users (email,password_hash,display_name,role,city)
       VALUES ($1,$2,$3,$4,$5)
       RETURNING id,email,display_name,role,city,verification_status,is_admin,admin_role,created_at`,
      [email,passwordHash,input.displayName,input.role,input.city]
    );
    await createSession(result.rows[0]);
    return json({ user: result.rows[0] }, 201);
  } catch (error) {
    if (error?.code === "23505") return json({ error: "An account with that email already exists." }, 409);
    if (error?.name === "ZodError") return json({ error: error.issues[0]?.message || "Check the form fields." }, 400);
    return errorResponse(error);
  }
}
