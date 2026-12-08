import { z } from "zod";
import { db } from "../../../lib/db.js";
import { requireUser } from "../../../lib/auth.js";
import { ensureSameOrigin, errorResponse, json } from "../../../lib/http.js";
import { storeEncryptedDocument } from "../../../lib/verification-storage.js";
import { unlink } from "node:fs/promises";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  legalName: z.string().trim().min(3).max(120),
  dateOfBirth: z.iso.date(),
  idType: z.enum(["national_id","passport","drivers_license","voters_card"]),
  idLast4: z.string().regex(/^\d{4}$/),
  address: z.string().trim().min(8).max(240),
});

export async function GET() {
  try {
    const user = await requireUser();
    const result = await db.query(
      `SELECT id,status,reviewer_note,submitted_at,reviewed_at FROM verification_requests
       WHERE user_id=$1 ORDER BY submitted_at DESC LIMIT 1`, [user.id]
    );
    return json({ request: result.rows[0] || null, verificationStatus: user.verification_status });
  } catch (error) { return errorResponse(error); }
}

export async function POST(request) {
  const savedFiles = [];
  try {
    ensureSameOrigin(request);
    const user = await requireUser();
    if (user.verification_status === "verified") return json({ error: "Your account is already verified." }, 409);
    const form = await request.formData();
    const input = schema.parse({
      legalName: form.get("legalName"),
      dateOfBirth: form.get("dateOfBirth"),
      idType: form.get("idType"),
      idLast4: form.get("idLast4"),
      address: form.get("address"),
    });
    const dob = new Date(`${input.dateOfBirth}T00:00:00.000Z`);
    const today = new Date();
    const eighteenthBirthday = new Date(Date.UTC(dob.getUTCFullYear()+18,dob.getUTCMonth(),dob.getUTCDate()));
    if (dob > today || today < eighteenthBirthday) return json({ error: "You must be at least 18 to join Zekor." }, 400);
    const files = form.getAll("files").filter((file) => file && typeof file.arrayBuffer === "function" && file.size > 0);
    if (!files.length || files.length > 2) return json({ error: "Upload one or two clear identity documents (PDF, JPEG, or PNG; max 5 MB each)." }, 400);
    for (const file of files) {
      if (!new Set(["application/pdf","image/jpeg","image/png"]).has(file.type)) return json({ error: "Only PDF, JPEG, and PNG files are accepted." }, 400);
      savedFiles.push({ file, stored: await storeEncryptedDocument(file) });
    }
    const client = await db.connect();
    let requestRow;
    try {
      await client.query("BEGIN");
      const pending = await client.query(`SELECT id FROM verification_requests WHERE user_id=$1 AND status='pending'`, [user.id]);
      if (pending.rows[0]) throw Object.assign(new Error("Your verification is already under review."), { status: 409 });
      const inserted = await client.query(
        `INSERT INTO verification_requests (user_id,legal_name,date_of_birth,id_type,id_number_last4,address)
         VALUES ($1,$2,$3,$4,$5,$6) RETURNING id,status,submitted_at`,
        [user.id,input.legalName,input.dateOfBirth,input.idType,input.idLast4,input.address]
      );
      requestRow = inserted.rows[0];
      for (const { file, stored } of savedFiles) {
        await client.query(
          `INSERT INTO verification_documents (request_id,encrypted_path,original_name,mime_type,byte_size)
           VALUES ($1,$2,$3,$4,$5)`,
          [requestRow.id,stored.filePath,String(file.name).slice(0,180),stored.mimeType,stored.byteSize]
        );
      }
      await client.query(`UPDATE users SET verification_status='pending' WHERE id=$1`, [user.id]);
      await client.query(`INSERT INTO audit_events (actor_id,event_type,subject_id) VALUES ($1,'verification.submitted',$2)`, [user.id,requestRow.id]);
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally { client.release(); }
    return json({ request: requestRow, verificationStatus: "pending" }, 201);
  } catch (error) {
    await Promise.all(savedFiles.map(({ stored }) => unlink(stored.filePath).catch(() => {})));
    if (error?.name === "ZodError") return json({ error: error.issues[0]?.message || "Check your details." }, 400);
    return errorResponse(error);
  }
}
