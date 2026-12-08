import { db } from "../lib/db.js";
import { hashPassword } from "../lib/passwords.js";

const email=process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password=process.env.ADMIN_PASSWORD;
const adminRole=process.env.ADMIN_ROLE || "admin";
if(!email||!password)throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD for a one-time admin bootstrap.");
if(password.length<14)throw new Error("ADMIN_PASSWORD must be at least 14 characters.");
if(!["admin","super_admin"].includes(adminRole))throw new Error("ADMIN_ROLE must be admin or super_admin.");
const passwordHash=await hashPassword(password);
try{
  await db.query(
    `INSERT INTO users(email,password_hash,display_name,role,verification_status,is_admin,admin_role)
     VALUES($1,$2,'Zekor Administrator','business','verified',TRUE,$3)
     ON CONFLICT(email) DO UPDATE SET password_hash=EXCLUDED.password_hash,is_admin=TRUE,admin_role=EXCLUDED.admin_role,verification_status='verified'`,
    [email,passwordHash,adminRole]
  );
  console.log(`${adminRole} access enabled for ${email}. Keep this account protected.`);
}finally{await db.end()}
