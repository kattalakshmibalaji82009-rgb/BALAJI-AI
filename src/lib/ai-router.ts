import { decryptSecret } from "./crypto";
import { createSupabaseAdminClient } from "./supabase-server";
import { SubscriptionPlanCode, ToolSlug } from "./types";

const PLAN_RANK: Record<SubscriptionPlanCode, number> = {
  FREE: 1,
  PREMIUM: 2,
  DIAMOND: 3,
};

interface ChatMessageInput {
  role: "system" | "user" | "assistant";
  content: string;
}

interface RouteAiRequestParams {
  userId: string;
  userPlan: SubscriptionPlanCode;
  tokensUsed: number;
  tokenLimit: number;
  toolSlug: ToolSlug;
  messages: ChatMessageInput[];
}

export interface RouteAiResult {
  reply: string;
  requestedProvider: string;
  actualProvider: string;
  modelUsed: string;
  failoverUsed: boolean;
  estimatedTokens: number;
}

async function callOpenAiCompatibleProvider(params: {
  baseUrl: string;
  apiKey: string;
  model: string;
  providerKey: string;
  messages: ChatMessageInput[];
}): Promise<string> {
  const cleanBase = params.baseUrl.replace(/\/+$/, "");
  const endpoint = `${cleanBase}/chat/completions`;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${params.apiKey}`,
  };

  if (params.providerKey === "openrouter") {
    headers["HTTP-Referer"] = process.env.NEXT_PUBLIC_SITE_URL || "https://balaji-ai.vercel.app";
    headers["X-Title"] = "BALAJI AI";
  }

  const response = await fetch(endpoint, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: params.model,
      messages: params.messages,
      temperature: 0.7,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Provider ${params.providerKey} error (${response.status}): ${errText}`);
  }

  const data = await response.json();
  const content = data?.choices?.[0]?.message?.content;

  if (!content || typeof content !== "string") {
    throw new Error(`Provider ${params.providerKey} returned an empty response.`);
  }

  return content;
}

export async function routeAiRequest(
  params: RouteAiRequestParams
): Promise<RouteAiResult> {
  const adminDb = createSupabaseAdminClient();

  const { data: rule } = await adminDb
    .from("tool_routing_rules")
    .select("*")
    .eq("tool_slug", params.toolSlug)
    .maybeSingle();

  const minPlan: SubscriptionPlanCode = rule?.min_plan || "FREE";
  if (PLAN_RANK[params.userPlan] < PLAN_RANK[minPlan]) {
    throw new Error(
      `This tool requires the ${minPlan} plan or higher. Your current plan is ${params.userPlan}.`
    );
  }

  if (params.tokensUsed >= params.tokenLimit) {
    throw new Error(
      "You have reached your monthly token limit. Upgrade your plan or ask an Administrator to adjust limits."
    );
  }

  const primaryProviderKey = rule?.primary_provider_key || "nvidia_nim";
  const primaryModelId = rule?.primary_model_id || "meta/llama-3.3-70b-instruct";
  const fallbackProviderKey = rule?.fallback_provider_key || "openrouter";
  const fallbackModelId =
    rule?.fallback_model_id || "meta-llama/llama-3.3-70b-instruct:free";

  const { data: providers } = await adminDb
    .from("ai_providers")
    .select("*")
    .in("provider_key", [primaryProviderKey, fallbackProviderKey])
    .eq("is_enabled", true);

  const providerMap = new Map<string, any>();
  for (const p of providers || []) {
    providerMap.set(p.provider_key, p);
  }

  const attemptOrder: Array<{
    providerKey: string;
    modelId: string;
    isFallback: boolean;
  }> = [
    {
      providerKey: primaryProviderKey,
      modelId: primaryModelId,
      isFallback: false,
    },
    {
      providerKey: fallbackProviderKey,
      modelId: fallbackModelId,
      isFallback: true,
    },
  ];

  let lastError: Error | null = null;
  const totalInputChars = params.messages.reduce((sum, m) => sum + m.content.length, 0);

  for (const attempt of attemptOrder) {
    const providerRow = providerMap.get(attempt.providerKey);
    if (!providerRow || !providerRow.encrypted_api_key) {
      lastError = new Error(
        `Provider "${attempt.providerKey}" is not enabled or has no API key configured.`
      );
      continue;
    }

    if (
      Number(providerRow.current_spend_inr || 0) >=
      Number(providerRow.daily_spend_limit_inr || 500)
    ) {
      lastError = new Error(`Provider "${attempt.providerKey}" reached its spend limit.`);
      continue;
    }

    try {
      const apiKey = decryptSecret(providerRow.encrypted_api_key);
      const reply = await callOpenAiCompatibleProvider({
        baseUrl: providerRow.base_url,
        apiKey,
        model: attempt.modelId,
        providerKey: attempt.providerKey,
        messages: params.messages,
      });

      const estimatedTokens = Math.max(
        50,
        Math.ceil((totalInputChars + reply.length) / 4)
      );

      await adminDb.from("ai_usage_logs").insert({
        user_id: params.userId,
        tool_slug: params.toolSlug,
        requested_provider: primaryProviderKey,
        actual_provider: attempt.providerKey,
        model_used: attempt.modelId,
        failover_used: attempt.isFallback,
        tokens_estimated: estimatedTokens,
        cost_inr: 0,
        status: "success",
      });

      await adminDb
        .from("profiles")
        .update({
          monthly_tokens_used: params.tokensUsed + estimatedTokens,
        })
        .eq("id", params.userId);

      return {
        reply,
        requestedProvider: primaryProviderKey,
        actualProvider: attempt.providerKey,
        modelUsed: attempt.modelId,
        failoverUsed: attempt.isFallback,
        estimatedTokens,
      };
    } catch (err: any) {
      lastError = err instanceof Error ? err : new Error("Provider request failed.");
    }
  }

  await adminDb.from("ai_usage_logs").insert({
    user_id: params.userId,
    tool_slug: params.toolSlug,
    requested_provider: primaryProviderKey,
    actual_provider: fallbackProviderKey,
    model_used: fallbackModelId,
    failover_used: true,
    tokens_estimated: 0,
    cost_inr: 0,
    status: "failed",
  });

  throw (
    lastError ||
    new Error("All configured AI providers failed. Please check Administrator API settings.")
  );
}
