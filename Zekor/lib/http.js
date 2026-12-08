export function json(data, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

export function errorResponse(error) {
  const status = Number(error?.status) || 500;
  if (status >= 500) console.error("Zekor API error:", error);
  return json({ error: status >= 500 ? "Something went wrong. Please try again." : error.message }, status);
}

export function ensureSameOrigin(request) {
  const origin = request.headers.get("origin");
  if (!origin) return;
  const expected = process.env.APP_ORIGIN || new URL(request.url).origin;
  if (new URL(origin).origin !== new URL(expected).origin) {
    throw Object.assign(new Error("Request origin rejected."), { status: 403 });
  }
}

export async function readJson(request) {
  try { return await request.json(); }
  catch { throw Object.assign(new Error("Invalid JSON request."), { status: 400 }); }
}
