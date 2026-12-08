import { clearSession } from "../../../../lib/auth.js";
import { ensureSameOrigin, json } from "../../../../lib/http.js";

export async function POST(request) {
  try { ensureSameOrigin(request); await clearSession(); return json({ ok: true }); }
  catch { return json({ error: "Could not sign out." }, 400); }
}
