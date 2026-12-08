import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { db } from "./db.js";
export { hashPassword, verifyPassword } from "./passwords.js";

const COOKIE = "zekor_session";

function secretKey() {
  const value = process.env.SESSION_SECRET || (process.env.NODE_ENV !== "production"
    ? "zekor-local-development-session-secret-2026"
    : "");
  if (!value || value.length < 32) throw new Error("SESSION_SECRET must contain at least 32 characters.");
  return new TextEncoder().encode(value);
}

export async function createSession(user) {
  const token = await new SignJWT({
    sub: user.id,
    email: user.email,
    adminRole: user.admin_role || (user.is_admin ? "admin" : "member"),
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secretKey());
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSession() {
  const jar = await cookies();
  jar.set(COOKIE, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 0 });
}

export async function getCurrentUser() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey());
    const result = await db.query(
      `SELECT id,email,display_name,phone,city,role,bio,verification_status,is_admin,admin_role,created_at
       FROM users WHERE id=$1`, [payload.sub]
    );
    return result.rows[0] || null;
  } catch {
    return null;
  }
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) throw Object.assign(new Error("Sign in to continue."), { status: 401 });
  return user;
}

export async function requireVerifiedUser() {
  const user = await requireUser();
  if (user.verification_status !== "verified") {
    throw Object.assign(new Error("Complete identity screening before using marketplace actions."), { status: 403 });
  }
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (!user.is_admin || !["admin", "super_admin"].includes(user.admin_role)) {
    throw Object.assign(new Error("Admin access required."), { status: 403 });
  }
  return user;
}

export async function requireSuperAdmin() {
  const user = await requireUser();
  if (user.admin_role !== "super_admin") {
    throw Object.assign(new Error("Super-admin access required."), { status: 403 });
  }
  return user;
}
