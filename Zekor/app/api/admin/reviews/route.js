import { db } from "../../../../lib/db.js";
import { requireAdmin } from "../../../../lib/auth.js";
import { errorResponse, json } from "../../../../lib/http.js";

export const runtime = "nodejs";
export async function GET() {
  try {
    await requireAdmin();
    const result = await db.query(
      `SELECT r.id,r.legal_name,r.date_of_birth,r.id_type,r.id_number_last4,r.address,r.status,r.submitted_at,
              u.email,u.display_name,u.city,
              COALESCE(json_agg(json_build_object('id',d.id,'name',d.original_name,'mimeType',d.mime_type,'size',d.byte_size))
                FILTER (WHERE d.id IS NOT NULL),'[]'::json) AS documents
       FROM verification_requests r JOIN users u ON u.id=r.user_id
       LEFT JOIN verification_documents d ON d.request_id=r.id
       WHERE r.status='pending' GROUP BY r.id,u.id ORDER BY r.submitted_at ASC LIMIT 100`
    );
    return json({ reviews: result.rows });
  } catch (error) { return errorResponse(error); }
}
