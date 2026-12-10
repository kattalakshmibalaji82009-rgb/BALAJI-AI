import { NextResponse } from "next/server";
import { createSupabaseServerClient, createSupabaseAdminClient } from "@/lib/supabase-server";
import { decryptSecret } from "@/lib/crypto";

export async function POST(request: Request) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const adminDb = createSupabaseAdminClient();
    const { data: profile } = await adminDb
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profile?.role !== "administrator") {
      return NextResponse.json({ error: "Administrator access required" }, { status: 403 });
    }

    const { provider_key } = await request.json();
    const { data: provider } = await adminDb
      .from("ai_providers")
      .select("*")
      .eq("provider_key", provider_key)
      .single();

    if (!provider || !provider.encrypted_api_key) {
      return NextResponse.json(
        { ok: false, message: "No encrypted API key saved for this provider." },
        { status: 400 }
      );
    }

    const apiKey = decryptSecret(provider.encrypted_api_key);
    const cleanBase = String(provider.base_url).replace(/\/+$/, "");

    const res = await fetch(`${cleanBase}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: provider.default_model,
        messages: [{ role: "user", content: "Reply with OK." }],
        max_tokens: 10,
      }),
    });

    const statusText = res.ok ? "connected" : `error_${res.status}`;
    await adminDb
      .from("ai_providers")
      .update({
        last_test_status: statusText,
        last_tested_at: new Date().toISOString(),
      })
      .eq("provider_key", provider_key);

    if (!res.ok) {
      const details = await res.text();
      return NextResponse.json(
        { ok: false, message: `Connection test failed (${res.status}): ${details.slice(0, 200)}` },
        { status: 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      message: `Successfully connected to ${provider.display_name} (${provider.default_model}).`,
    });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, message: err?.message || "Connection test error." },
      { status: 500 }
    );
  }
}
