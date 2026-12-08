import { z } from "zod";
import { db } from "../../../../../lib/db.js";
import { requireVerifiedUser } from "../../../../../lib/auth.js";
import { ensureSameOrigin, errorResponse, json, readJson } from "../../../../../lib/http.js";

export const runtime = "nodejs";
const schema = z.object({ message: z.string().trim().min(10).max(1200) }).strict();

export async function POST(request, context) {
  try {
    ensureSameOrigin(request);
    const user = await requireVerifiedUser();
    const { id } = await context.params;
    const { message } = schema.parse(await readJson(request));
    const result = await db.query(`SELECT owner_id FROM listings WHERE id=$1 AND status='published'`, [id]);
    if (!result.rows[0]) return json({ error: "Listing not found." }, 404);
    if (result.rows[0].owner_id === user.id) return json({ error: "You can’t contact yourself about your own listing." }, 400);
    const client = await db.connect();
    let inquiryId;
    try {
      await client.query("BEGIN");
      const inserted = await client.query(
        `INSERT INTO inquiries (listing_id,sender_id,message) VALUES ($1,$2,$3)
         ON CONFLICT (listing_id,sender_id) DO UPDATE SET message=EXCLUDED.message,status='new',created_at=NOW()
         RETURNING id`, [id,user.id,message]
      );
      inquiryId = inserted.rows[0].id;
      await client.query(`INSERT INTO inquiry_messages (inquiry_id,author_id,body) VALUES ($1,$2,$3)`,[inquiryId,user.id,message]);
      await client.query("COMMIT");
    } catch (error) { await client.query("ROLLBACK"); throw error; }
    finally { client.release(); }
    return json({ ok: true, inquiryId }, 201);
  } catch (error) {
    if (error?.name === "ZodError") return json({ error: error.issues[0]?.message || "Check the message." }, 400);
    return errorResponse(error);
  }
}
