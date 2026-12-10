export type UserRole = "administrator" | "viewer";

export type SubscriptionPlanCode = "FREE" | "PREMIUM" | "DIAMOND";

export type ToolSlug =
  | "chat"
  | "writing"
  | "study"
  | "coding"
  | "summarizer"
  | "resume"
  | "career"
  | "pdf"
  | "image"
  | "productivity";

export interface UserProfile {
  id: string;
  email: string;
  full_name: string | null;
  role: UserRole;
  plan: SubscriptionPlanCode;
  monthly_token_limit: number;
  monthly_tokens_used: number;
  subscription_status: string;
  razorpay_subscription_id: string | null;
}

export interface AiProviderConfig {
  id: string;
  provider_key: string;
  display_name: string;
  base_url: string;
  default_model: string;
  backup_model: string | null;
  has_api_key?: boolean;
  is_enabled: boolean;
  priority_order: number;
  daily_spend_limit_inr: number;
  current_spend_inr: number;
  last_test_status: string | null;
  last_tested_at: string | null;
}

export interface ToolRoutingRule {
  id: string;
  tool_slug: ToolSlug;
  tool_label: string;
  primary_provider_key: string;
  primary_model_id: string;
  fallback_provider_key: string;
  fallback_model_id: string;
  min_plan: SubscriptionPlanCode;
}

export interface SubscriptionPlanInfo {
  plan_code: SubscriptionPlanCode;
  title: string;
  price_inr: number;
  billing_cycle: string;
  monthly_token_limit: number;
  description: string;
  is_active: boolean;
}
