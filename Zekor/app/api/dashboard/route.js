import { db } from "../../../lib/db.js";
import { requireUser } from "../../../lib/auth.js";
import { errorResponse, json } from "../../../lib/http.js";

export const runtime = "nodejs";
export async function GET() {
  try {
    const user = await requireUser();
    const [listings, inquiries, metrics] = await Promise.all([
      db.query(`SELECT id,kind,title,category,city,price_label,status,created_at FROM listings WHERE owner_id=$1 ORDER BY created_at DESC`,[user.id]),
      db.query(
        `SELECT i.id,i.listing_id,i.sender_id,i.message AS opening_message,i.status,i.created_at,
                l.title AS listing_title,l.owner_id,
                CASE WHEN i.sender_id=$1 THEN own.display_name ELSE sender.display_name END AS other_name,
                CASE WHEN i.sender_id=$1 THEN 'sent' ELSE 'received' END AS direction,
                COALESCE((SELECT json_agg(json_build_object('id',m.id,'body',m.body,'author_id',m.author_id,'sent_at',m.sent_at) ORDER BY m.sent_at)
                  FROM inquiry_messages m WHERE m.inquiry_id=i.id),'[]'::json) AS messages
         FROM inquiries i JOIN listings l ON l.id=i.listing_id
         JOIN users sender ON sender.id=i.sender_id JOIN users own ON own.id=l.owner_id
         WHERE i.sender_id=$1 OR l.owner_id=$1 ORDER BY i.created_at DESC`,[user.id]
      ),
      db.query(
        `SELECT
          (SELECT COUNT(*)::int FROM listings WHERE owner_id=$1) AS total_listings,
          (SELECT COUNT(*)::int FROM listings WHERE owner_id=$1 AND status='published') AS published_listings,
          (SELECT COUNT(*)::int FROM inquiries i JOIN listings l ON l.id=i.listing_id WHERE i.sender_id=$1 OR l.owner_id=$1) AS conversations,
          (SELECT COUNT(*)::int FROM inquiries i JOIN listings l ON l.id=i.listing_id WHERE l.owner_id=$1) AS received_enquiries,
          (SELECT COUNT(*)::int FROM inquiries i JOIN listings l ON l.id=i.listing_id WHERE l.owner_id=$1 AND i.status='new') AS unread_enquiries`,
        [user.id]
      ),
    ]);
    return json({ listings:listings.rows, inquiries:inquiries.rows, metrics:metrics.rows[0] });
  } catch (error) { return errorResponse(error); }
}
