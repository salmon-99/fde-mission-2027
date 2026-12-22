import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const allowedOrigins = new Set([
  "https://salmon-99.github.io",
  "http://localhost:8000",
  "http://localhost:5173"
]);
const siteUrl = "https://salmon-99.github.io/fde-mission-2027/";

function jsonResponse(status: number, payload: Record<string, unknown>, origin: string) {
  const headers = new Headers({
    "Content-Type": "application/json",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Vary": "Origin"
  });
  if (allowedOrigins.has(origin)) headers.set("Access-Control-Allow-Origin", origin);
  return new Response(status === 204 ? null : JSON.stringify(payload), { status, headers });
}

Deno.serve(async (request: Request) => {
  const origin = request.headers.get("origin") || "";
  if (request.method === "OPTIONS") return jsonResponse(204, {}, origin);
  if (request.method !== "POST") return jsonResponse(405, { error: "Method not allowed" }, origin);

  const authorization = request.headers.get("authorization") || "";
  const token = authorization.replace(/^Bearer\s+/i, "");
  if (!token || token === authorization) return jsonResponse(401, { error: "Sign in required" }, origin);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") || Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return jsonResponse(500, { error: "Supabase function secrets are not configured" }, origin);
  }

  const callerClient = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: "Bearer " + token } }
  });
  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });

  const { data: callerData, error: callerError } = await callerClient.auth.getUser(token);
  const caller = callerData?.user;
  if (callerError || !caller) return jsonResponse(401, { error: "Invalid sign-in session" }, origin);

  const primaryAdmin = String(caller.email || "").toLowerCase() === "salmonpamidi57@gmail.com";
  if (!primaryAdmin) {
    const { data: controls, error: controlsError } = await adminClient
      .from("app_user_controls")
      .select("app_role,is_enabled")
      .eq("user_id", caller.id)
      .maybeSingle();
    if (controlsError) return jsonResponse(500, { error: "Could not verify administrator access" }, origin);
    if (controls?.app_role !== "admin" || controls?.is_enabled !== true) {
      return jsonResponse(403, { error: "Admin access required" }, origin);
    }
  }

  let input: { name?: unknown; email?: unknown; role?: unknown };
  try {
    input = await request.json();
  } catch {
    return jsonResponse(400, { error: "Invalid request body" }, origin);
  }

  const name = String(input.name || "").trim().slice(0, 80);
  const email = String(input.email || "").trim().toLowerCase();
  const role = String(input.role || "student");
  if (name.length < 1) return jsonResponse(400, { error: "Enter the user's name" }, origin);
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return jsonResponse(400, { error: "Enter a valid email address" }, origin);
  }
  if (role !== "student" && role !== "admin") {
    return jsonResponse(400, { error: "Role must be Student or Admin" }, origin);
  }
  if (email === "salmonpamidi57@gmail.com") {
    return jsonResponse(400, { error: "That account is already the primary administrator" }, origin);
  }

  const { data: inviteData, error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(email, {
    data: { name, full_name: name },
    redirectTo: siteUrl
  });
  if (inviteError || !inviteData?.user) {
    return jsonResponse(400, { error: inviteError?.message || "Could not send the invitation" }, origin);
  }

  const { error: controlError } = await adminClient
    .from("app_user_controls")
    .upsert(
      { user_id: inviteData.user.id, app_role: role, is_enabled: true, updated_at: new Date().toISOString() },
      { onConflict: "user_id" }
    );
  if (controlError) {
    await adminClient.auth.admin.deleteUser(inviteData.user.id);
    return jsonResponse(500, { error: "User invitation setup failed; the new account was rolled back" }, origin);
  }

  return jsonResponse(200, { ok: true, email, role, message: "Invitation sent" }, origin);
});
