import { NextResponse } from "next/server";
import { createSupabaseServerClient, createSupabaseAdminClient } from "@/lib/supabase-server";
import { routeAiRequest } from "@/lib/ai-router";
import { SubscriptionPlanCode, ToolSlug } from "@/lib/types";

const ALLOWED_TOOLS: ToolSlug[] = [
  "chat",
  "writing",
  "study",
  "coding",
  "summarizer",
  "resume",
  "career",
  "pdf",
  "image",
  "productivity",
];

export async function POST(request: Request) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "Please sign in with Google to use BALAJI AI tools." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const toolSlug: ToolSlug = ALLOWED_TOOLS.includes(body?.toolSlug)
      ? body.toolSlug
      : "chat";
    const promptText = String(body?.prompt || "").trim();
    const incomingMessages = Array.isArray(body?.messages) ? body.messages : [];

    if (!promptText && incomingMessages.length === 0) {
      return NextResponse.json(
        { error: "Please enter a prompt or message." },
        { status: 400 }
      );
    }

    const adminDb = createSupabaseAdminClient();
    const { data: profile } = await adminDb
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();

    if (!profile) {
      return NextResponse.json(
        { error: "User profile not found." },
        { status: 404 }
      );
    }

    const formattedMessages =
      incomingMessages.length > 0
        ? incomingMessages.slice(-10).map((m: any) => ({
            role:
              m?.role === "assistant" || m?.role === "system" ? m.role : "user",
            content: String(m?.content || "").slice(0, 8000),
          }))
        : [{ role: "user" as const, content: promptText.slice(0, 8000) }];

    const result = await routeAiRequest({
      userId: profile.id,
      userPlan: (profile.plan as SubscriptionPlanCode) || "FREE",
      tokensUsed: Number(profile.monthly_tokens_used || 0),
      tokenLimit: Number(profile.monthly_token_limit || 25000),
      toolSlug,
      messages: formattedMessages,
    });

    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to process AI request." },
      { status: 500 }
    );
  }
}
