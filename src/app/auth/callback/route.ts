import { NextResponse } from "next/server";
import { createSupabaseServerClient, createSupabaseAdminClient } from "@/lib/supabase-server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/dashboard";

  if (code) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error && data.user) {
      const adminDb = createSupabaseAdminClient();
      const bootstrapEmail = process.env.INITIAL_ADMIN_EMAIL?.trim().toLowerCase();
      const userEmail = data.user.email?.trim().toLowerCase();

      // Ensure profile exists and optionally provision initial bootstrap administrator if configured
      const { data: existingProfile } = await adminDb
        .from("profiles")
        .select("id, role")
        .eq("id", data.user.id)
        .maybeSingle();

      if (!existingProfile && userEmail) {
        const shouldBeAdmin = Boolean(bootstrapEmail && userEmail === bootstrapEmail);
        await adminDb.from("profiles").insert({
          id: data.user.id,
          email: userEmail,
          full_name:
            data.user.user_metadata?.full_name || userEmail.split("@")[0] || "User",
          role: shouldBeAdmin ? "administrator" : "viewer",
          plan: "FREE",
          monthly_token_limit: 25000,
          monthly_tokens_used: 0,
        });
      } else if (
        existingProfile &&
        existingProfile.role !== "administrator" &&
        bootstrapEmail &&
        userEmail === bootstrapEmail
      ) {
        await adminDb
          .from("profiles")
          .update({ role: "administrator" })
          .eq("id", data.user.id);
      }

      const safeNext = next.startsWith("/") ? next : "/dashboard";
      return NextResponse.redirect(`${origin}${safeNext}`);
    }
  }

  return NextResponse.redirect(`${origin}/?auth_error=1`);
}
