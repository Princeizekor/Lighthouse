import { db } from "../../../../../../../lib/db.js";
import { requireAdmin } from "../../../../../../../lib/auth.js";
import { errorResponse } from "../../../../../../../lib/http.js";
import { readEncryptedDocument } from "../../../../../../../lib/verification-storage.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request, context) {
  try {
    await requireAdmin();
    const { id, documentId } = await context.params;
    const result = await db.query(
      `SELECT d.encrypted_path,d.original_name,d.mime_type FROM verification_documents d
       JOIN verification_requests r ON r.id=d.request_id WHERE r.id=$1 AND d.id=$2`, [id,documentId]
    );
    if (!result.rows[0]) return Response.json({ error: "Document not found." }, { status: 404 });
    const doc = result.rows[0];
    const bytes = await readEncryptedDocument(doc.encrypted_path);
    const safeName = doc.original_name.replace(/[\r\n"\\]/g, "_");
    return new Response(bytes, { headers: {
      "Content-Type": doc.mime_type,
      "Content-Disposition": `inline; filename="${safeName}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    }});
  } catch (error) {
    const result = errorResponse(error);
    return result;
  }
}
