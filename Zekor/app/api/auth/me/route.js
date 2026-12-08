import { getCurrentUser } from "../../../../lib/auth.js";
import { errorResponse, json } from "../../../../lib/http.js";

export const runtime = "nodejs";
export async function GET() {
  try { return json({ user: await getCurrentUser() }); }
  catch (error) { return errorResponse(error); }
}
