import { z } from "zod";
import { db } from "../../../../lib/db.js";
import { createSession, verifyPassword } from "../../../../lib/auth.js";
import { ensureSameOrigin, errorResponse, json, readJson } from "../../../../lib/http.js";

export const runtime = "nodejs";
const schema = z.object({ email: z.email().max(254), password: z.string().min(1).max(128) }).strict();

export async function POST(request) {
  try {
    ensureSameOrigin(request);
    const input = schema.parse(await readJson(request));
    const result = await db.query(
      `SELECT id,email,password_hash,display_name,role,city,verification_status,is_admin,admin_role
       FROM users WHERE email=$1`, [input.email.trim().toLowerCase()]
    );
    const user = result.rows[0];
    const valid = user && await verifyPassword(input.password, user.password_hash);
    if (!valid) return json({ error: "Email or password is incorrect." }, 401);
    await createSession(user);
    const { password_hash, ...safeUser } = user;
    return json({ user: safeUser });
  } catch (error) {
    if (error?.name === "ZodError") return json({ error: "Enter a valid email and password." }, 400);
    return errorResponse(error);
  }
}
