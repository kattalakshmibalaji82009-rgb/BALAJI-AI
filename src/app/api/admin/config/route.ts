import { NextResponse } from "next/server";
import { createSupabaseServerClient, createSupabaseAdminClient } from "@/lib/supabase-server";
import { encryptSecret } from "@/lib/crypto";

async function verifyAdmin() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false as const, status: 401, error: "Unauthorized" };
  }

  const adminDb = createSupabaseAdminClient();
  const { data: profile } = await adminDb
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "administrator") {
    return { ok: false as const, status: 403, error: "Administrator access required" };
  }

  return { ok: true as const, adminDb, userId: user.id };
}

export async function GET() {
  const auth = await verifyAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const [providersRes, rulesRes, plansRes, usersRes, logsRes] = await Promise.all([
    auth.adminDb.from("ai_providers").select("*").order("priority_order", { ascending: true }),
    auth.adminDb.from("tool_routing_rules").select("*").order("tool_slug", { ascending: true }),
    auth.adminDb.from("subscription_plans").select("*").order("price_inr", { ascending: true }),
    auth.adminDb
      .from("profiles")
      .select("id, email, full_name, role, plan, monthly_token_limit, monthly_tokens_used, subscription_status, created_at")
      .order("created_at", { ascending: false })
      .limit(100),
    auth.adminDb
      .from("ai_usage_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  // Strip raw encrypted strings from GET payload; only indicate whether a key is set
  const safeProviders = (providersRes.data || []).map((p: any) => ({
    ...p,
    has_api_key: Boolean(p.encrypted_api_key),
    encrypted_api_key: undefined,
  }));

  return NextResponse.json({
    providers: safeProviders,
    routingRules: rulesRes.data || [],
    plans: plansRes.data || [],
    users: usersRes.data || [],
    usageLogs: logsRes.data || [],
  });
}

export async function POST(request: Request) {
  const auth = await verifyAdmin();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await request.json();
    const action = body?.action;

    if (action === "save_provider") {
      const {
        provider_key,
        display_name,
        base_url,
        default_model,
        backup_model,
        api_key,
        is_enabled,
        priority_order,
        daily_spend_limit_inr,
      } = body;

      if (!provider_key || !base_url || !default_model) {
        return NextResponse.json(
          { error: "Provider key, base URL, and default model are required." },
          { status: 400 }
        );
      }

      const updatePayload: Record<string, any> = {
        provider_key: String(provider_key).trim(),
        display_name: String(display_name || provider_key).trim(),
        base_url: String(base_url).trim(),
        default_model: String(default_model).trim(),
        backup_model: backup_model ? String(backup_model).trim() : null,
        is_enabled: Boolean(is_enabled),
        priority_order: Number(priority_order || 1),
        daily_spend_limit_inr: Number(daily_spend_limit_inr || 500),
        updated_at: new Date().toISOString(),
      };

      if (typeof api_key === "string" && api_key.trim().length > 0) {
        updatePayload.encrypted_api_key = encryptSecret(api_key.trim());
      }

      const { error } = await auth.adminDb
        .from("ai_providers")
        .upsert(updatePayload, { onConflict: "provider_key" });

      if (error) throw error;
      return NextResponse.json({ success: true });
    }

    if (action === "save_routing_rule") {
      const {
        tool_slug,
        primary_provider_key,
        primary_model_id,
        fallback_provider_key,
        fallback_model_id,
        min_plan,
      } = body;

      const { error } = await auth.adminDb
        .from("tool_routing_rules")
        .update({
          primary_provider_key,
          primary_model_id,
          fallback_provider_key,
          fallback_model_id,
          min_plan,
          updated_at: new Date().toISOString(),
        })
        .eq("tool_slug", tool_slug);

      if (error) throw error;
      return NextResponse.json({ success: true });
    }

    if (action === "save_plan") {
      const { plan_code, price_inr, monthly_token_limit, description, is_active } = body;
      const { error } = await auth.adminDb
        .from("subscription_plans")
        .update({
          price_inr: Number(price_inr),
          monthly_token_limit: Number(monthly_token_limit),
          description: String(description || ""),
          is_active: Boolean(is_active),
          updated_at: new Date().toISOString(),
        })
        .eq("plan_code", plan_code);

      if (error) throw error;
      return NextResponse.json({ success: true });
    }

    if (action === "update_user") {
      const { target_user_id, role, plan, monthly_token_limit } = body;
      if (!target_user_id || !["administrator", "viewer"].includes(role)) {
        return NextResponse.json({ error: "Invalid user update parameters." }, { status: 400 });
      }

      const { error } = await auth.adminDb
        .from("profiles")
        .update({
          role,
          plan,
          monthly_token_limit: Number(monthly_token_limit),
          updated_at: new Date().toISOString(),
        })
        .eq("id", target_user_id);

      if (error) throw error;
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to save configuration." },
      { status: 500 }
    );
  }
}
