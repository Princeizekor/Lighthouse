import { randomBytes } from "node:crypto";
import pg from "pg";

if (!process.env.DATABASE_URL) throw new Error("Set DATABASE_URL before seeding.");
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const samples = [
  { email: "tunde.sample@zekor.example", name: "Tunde A.", role: "provider", city: "Lagos", kind: "service", title: "Reliable plumbing, done right", category: "Plumbing", summary: "Repairs, installations, and emergency call-outs from a screened local professional.", description: "Residential plumbing repairs, leak detection, tap and sink installation, pipe replacement, and emergency call-outs. I confirm scope and pricing before work begins.", price: "From \u20A615,000" },
  { email: "northline.sample@zekor.example", name: "Northline Logistics", role: "employer", city: "Lagos", kind: "job", title: "Customer support associate", category: "Customer service", summary: "A growing logistics firm is hiring a clear communicator for its Lagos team.", description: "Join a customer-focused operations team. Applicants should write clearly, be comfortable using web-based tools, and be available for a short screening interview.", price: "\u20A6180k-\u20A6240k / month" },
  { email: "musa.sample@zekor.example", name: "Musa Electricals", role: "provider", city: "Abuja", kind: "service", title: "Home electrical repairs", category: "Electrical", summary: "Fault finding, wiring, and safe fixture installation for homes and offices.", description: "Electrical troubleshooting, socket and lighting replacement, small installations, and scheduled maintenance. Job details are discussed before booking.", price: "Request a quote" },
  { email: "osa.sample@zekor.example", name: "Osa Leather Studio", role: "seller", city: "Benin City", kind: "product", title: "Handmade leather work bag", category: "Fashion & accessories", summary: "Locally crafted leather bag with custom sizing and direct maker support.", description: "A durable handcrafted work bag made to order. Choose a size, color, and optional monogram. Contact the maker for current production and delivery times.", price: "\u20A668,000" },
  { email: "zekor-business.sample@zekor.example", name: "Zekor Business Network", role: "business", city: "Port Harcourt", kind: "business", title: "Find a partner for your next venture", category: "Business partnership", summary: "Connect with screened founders and firms looking for a practical partner.", description: "A sample business partnership listing. Prospective partners should share their relevant experience, expected contribution, and the kind of collaboration they are seeking.", price: "Partnership opportunity" },
  { email: "harvest.sample@zekor.example", name: "Harvest Bridge Foods", role: "business", city: "Ibadan", kind: "investment", title: "Agri-processing expansion round", category: "Investment", summary: "A local food processor is seeking qualified investors for its next phase.", description: "A sample investment opportunity for demonstration only. Do your own due diligence. No offer, guarantee of returns, or investment transaction is made through Zekor.", price: "Investor enquiry" },
];

try {
  for (const sample of samples) {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      let user = await client.query("SELECT id FROM users WHERE email=$1", [sample.email]);
      if (!user.rows[0]) {
        user = await client.query(
          `INSERT INTO users(email,password_hash,display_name,role,city,verification_status)
           VALUES($1,$2,$3,$4,$5,'verified') RETURNING id`,
          [sample.email, `seed:${randomBytes(24).toString("hex")}`, sample.name, sample.role, sample.city]
        );
      }
      await client.query(
        `INSERT INTO listings(owner_id,kind,title,category,summary,description,city,price_label)
         SELECT $1,$2,$3,$4,$5,$6,$7,$8 WHERE NOT EXISTS (SELECT 1 FROM listings WHERE owner_id=$1 AND title=$3)`,
        [user.rows[0].id, sample.kind, sample.title, sample.category, sample.summary, sample.description, sample.city, sample.price]
      );
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }
  console.log(`Seeded ${samples.length} example listings. Sample members cannot sign in.`);
} finally {
  await pool.end();
}
