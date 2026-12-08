import { hashPassword } from "./passwords.js";

export const LOCAL_ACCOUNTS = [
  {
    email: "demo@zekor.local",
    password: "ZekorDemo123!",
    name: "Chidi Okafor",
    role: "provider",
    city: "Lagos",
    adminRole: "member",
  },
  {
    email: "admin@zekor.local",
    password: "ZekorAdmin123!",
    name: "Zekor Operations",
    role: "business",
    city: "Lagos",
    adminRole: "admin",
  },
  {
    email: "superadmin@zekor.local",
    password: "ZekorSuper123!",
    name: "Zekor Platform Owner",
    role: "business",
    city: "Abuja",
    adminRole: "super_admin",
  },
];

const SAMPLE_LISTINGS = [
  ["service", "Reliable plumbing, done right", "Plumbing", "Repairs, installations, and emergency call-outs from a screened local professional.", "Residential plumbing repairs, leak detection, fixture installation, and emergency call-outs. Scope and pricing are agreed before work begins.", "Lagos", "From NGN 15,000"],
  ["job", "Customer support associate", "Customer service", "A growing logistics firm is hiring a clear communicator for its Lagos team.", "Join a customer-focused operations team. Applicants should write clearly and be comfortable using web-based tools.", "Lagos", "NGN 180k-240k / month"],
  ["service", "Home electrical repairs", "Electrical", "Fault finding, wiring, and safe fixture installation for homes and offices.", "Electrical troubleshooting, socket and lighting replacement, small installations, and scheduled maintenance.", "Abuja", "Request a quote"],
  ["product", "Handmade leather work bag", "Fashion & accessories", "Locally crafted leather bag with custom sizing and direct maker support.", "A durable handcrafted work bag made to order, with size, color, and optional monogram choices.", "Benin City", "NGN 68,000"],
  ["business", "Find a partner for your next venture", "Business partnership", "Connect with screened founders and firms looking for a practical partner.", "Prospective partners can share relevant experience, expected contribution, and the collaboration they are seeking.", "Port Harcourt", "Partnership opportunity"],
  ["investment", "Agri-processing expansion round", "Investment", "A local food processor is seeking qualified investors for its next phase.", "A demonstration investment opportunity. Complete independent legal and financial due diligence before making commitments.", "Ibadan", "Investor enquiry"],
];

export async function bootstrapLocalDatabase(database) {
  for (const account of LOCAL_ACCOUNTS) {
    const passwordHash = await hashPassword(account.password);
    await database.query(
      `INSERT INTO users
         (email,password_hash,display_name,role,city,bio,verification_status,is_admin,admin_role)
       VALUES ($1,$2,$3,$4,$5,$6,'verified',$7,$8)
       ON CONFLICT (email) DO UPDATE SET
         password_hash=EXCLUDED.password_hash,
         display_name=EXCLUDED.display_name,
         verification_status='verified',
         is_admin=EXCLUDED.is_admin,
         admin_role=EXCLUDED.admin_role`,
      [
        account.email,
        passwordHash,
        account.name,
        account.role,
        account.city,
        "Local demonstration account for testing the complete Zekor experience.",
        account.adminRole !== "member",
        account.adminRole,
      ],
    );
  }

  const owner = await database.query("SELECT id FROM users WHERE email=$1", [LOCAL_ACCOUNTS[0].email]);
  for (const [kind, title, category, summary, description, city, price] of SAMPLE_LISTINGS) {
    await database.query(
      `INSERT INTO listings (owner_id,kind,title,category,summary,description,city,price_label)
       SELECT $1,$2,$3,$4,$5,$6,$7,$8
       WHERE NOT EXISTS (SELECT 1 FROM listings WHERE title=$3)`,
      [owner.rows[0].id, kind, title, category, summary, description, city, price],
    );
  }
}
