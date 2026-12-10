-- Enable UUID extension
create extension if not exists "pgcrypto";

-- Profiles table with strictly two allowed roles: 'administrator' and 'viewer'
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text,
  role text not null default 'viewer' check (role in ('administrator', 'viewer')),
  plan text not null default 'FREE' check (plan in ('FREE', 'PREMIUM', 'DIAMOND')),
  monthly_token_limit integer not null default 25000,
  monthly_tokens_used integer not null default 0,
  subscription_status text not null default 'active',
  razorpay_subscription_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- AI Providers & Encrypted Keys (managed by Administrator)
create table if not exists public.ai_providers (
  id uuid primary key default gen_random_uuid(),
  provider_key text not null unique, -- e.g., 'nvidia_nim', 'openrouter', 'openai', 'gemini', 'anthropic', 'custom'
  display_name text not null,
  base_url text not null,
  default_model text not null,
  backup_model text,
  encrypted_api_key text,
  is_enabled boolean not null default false,
  priority_order integer not null default 1,
  daily_spend_limit_inr numeric(10,2) not null default 500.00,
  current_spend_inr numeric(10,2) not null default 0.00,
  last_test_status text default 'untested',
  last_tested_at timestamptz,
  updated_at timestamptz not null default now()
);

-- Tool Model Assignments (Administrator assigns default + backup providers/models per tool)
create table if not exists public.tool_routing_rules (
  id uuid primary key default gen_random_uuid(),
  tool_slug text not null unique, -- 'chat', 'writing', 'study', 'coding', 'summarizer', 'resume', 'career', 'pdf', 'image', 'productivity'
  tool_label text not null,
  primary_provider_key text not null default 'nvidia_nim',
  primary_model_id text not null default 'meta/llama-3.3-70b-instruct',
  fallback_provider_key text not null default 'openrouter',
  fallback_model_id text not null default 'meta-llama/llama-3.3-70b-instruct:free',
  min_plan text not null default 'FREE' check (min_plan in ('FREE', 'PREMIUM', 'DIAMOND')),
  updated_at timestamptz not null default now()
);

-- Subscription Plans (Configurable prices and limits by Administrator)
create table if not exists public.subscription_plans (
  plan_code text primary key check (plan_code in ('FREE', 'PREMIUM', 'DIAMOND')),
  title text not null,
  price_inr integer not null default 0,
  billing_cycle text not null default 'monthly',
  monthly_token_limit integer not null default 25000,
  description text not null,
  is_active boolean not null default true,
  updated_at timestamptz not null default now()
);

-- AI Request Logs & Failover Audit
create table if not exists public.ai_usage_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  tool_slug text not null,
  requested_provider text not null,
  actual_provider text not null,
  model_used text not null,
  failover_used boolean not null default false,
  tokens_estimated integer not null default 0,
  cost_inr numeric(10,4) not null default 0,
  status text not null default 'success',
  created_at timestamptz not null default now()
);

-- Saved Workspace Projects for Viewers
create table if not exists public.workspace_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  tool_slug text not null,
  title text not null,
  content text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Payment Audit Logs
create table if not exists public.payment_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  plan_code text not null check (plan_code in ('FREE', 'PREMIUM', 'DIAMOND')),
  razorpay_order_id text not null unique,
  razorpay_payment_id text,
  amount_inr integer not null,
  status text not null default 'created' check (status in ('created', 'verified', 'failed')),
  created_at timestamptz not null default now()
);

-- Helper function to check administrator role safely without RLS recursion
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'administrator'
  );
$$;

-- Trigger to create a 'viewer' profile automatically on new Google OAuth sign-up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role, plan, monthly_token_limit)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    'viewer',
    'FREE',
    25000
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Trigger preventing non-admins from elevating their own role or plan directly
create or replace function public.protect_profile_privilege_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    if new.role is distinct from old.role then
      raise exception 'Only administrators can change user roles.';
    end if;
    if new.plan is distinct from old.plan or new.monthly_token_limit is distinct from old.monthly_token_limit then
      raise exception 'Subscription plan updates must go through verified server payment processing.';
    end if;
  end if;
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists enforce_profile_privilege_protection on public.profiles;
create trigger enforce_profile_privilege_protection
  before update on public.profiles
  for each row execute procedure public.protect_profile_privilege_columns();

-- Enable Row Level Security on all tables
alter table public.profiles enable row level security;
alter table public.ai_providers enable row level security;
alter table public.tool_routing_rules enable row level security;
alter table public.subscription_plans enable row level security;
alter table public.ai_usage_logs enable row level security;
alter table public.workspace_items enable row level security;
alter table public.payment_transactions enable row level security;

-- Profiles policies
create policy "Users can view own profile or admin views all"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

create policy "Users can update own non-privileged profile fields or admin updates any"
  on public.profiles for update
  using (auth.uid() = id or public.is_admin());

-- Subscription plans are public read, admin write
create policy "Anyone can view active subscription plans"
  on public.subscription_plans for select
  using (true);

create policy "Only admins can modify subscription plans"
  on public.subscription_plans for all
  using (public.is_admin())
  with check (public.is_admin());

-- AI providers & routing rules: admin only
create policy "Only admins can view or manage ai_providers"
  on public.ai_providers for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "Only admins can view or manage tool_routing_rules"
  on public.tool_routing_rules for all
  using (public.is_admin())
  with check (public.is_admin());

-- Usage logs: users see own logs, admins see all
create policy "Users see own usage logs or admins see all"
  on public.ai_usage_logs for select
  using (auth.uid() = user_id or public.is_admin());

-- Workspace items: owner only
create policy "Users manage own workspace items"
  on public.workspace_items for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Payment transactions: user sees own, admin sees all
create policy "Users view own payments or admins view all"
  on public.payment_transactions for select
  using (auth.uid() = user_id or public.is_admin());

-- Seed initial subscription plans
insert into public.subscription_plans (plan_code, title, price_inr, billing_cycle, monthly_token_limit, description)
values
  ('FREE', 'FREE', 0, 'monthly', 25000, 'Basic AI chat, summarizer, and starter study workspace.'),
  ('PREMIUM', 'PREMIUM', 799, 'monthly', 250000, 'Expanded AI writing, coding, career prep, resume builder, and productivity tools.'),
  ('DIAMOND', 'DIAMOND', 1999, 'monthly', 1500000, 'Highest configured usage limits, priority multi-provider routing, and full studio access.')
on conflict (plan_code) do nothing;

-- Seed default provider records (API keys added securely by Administrator later)
insert into public.ai_providers (provider_key, display_name, base_url, default_model, backup_model, is_enabled, priority_order)
values
  ('nvidia_nim', 'NVIDIA NIM', 'https://integrate.api.nvidia.com/v1', 'meta/llama-3.3-70b-instruct', 'mistralai/mixtral-8x7b-instruct-v0.1', false, 1),
  ('openrouter', 'OpenRouter', 'https://openrouter.ai/api/v1', 'meta-llama/llama-3.3-70b-instruct:free', 'qwen/qwen-2.5-72b-instruct:free', false, 2),
  ('openai', 'OpenAI', 'https://api.openai.com/v1', 'gpt-4o-mini', 'gpt-4o', false, 3),
  ('gemini', 'Google Gemini', 'https://generativelanguage.googleapis.com/v1beta/openai', 'gemini-2.5-flash', 'gemini-2.5-pro', false, 4),
  ('anthropic', 'Anthropic', 'https://api.anthropic.com/v1', 'claude-3-5-sonnet-latest', 'claude-3-5-haiku-latest', false, 5)
on conflict (provider_key) do nothing;

-- Seed default tool routing rules
insert into public.tool_routing_rules (tool_slug, tool_label, primary_provider_key, primary_model_id, fallback_provider_key, fallback_model_id, min_plan)
values
  ('chat', 'AI Chat Assistant', 'nvidia_nim', 'meta/llama-3.3-70b-instruct', 'openrouter', 'meta-llama/llama-3.3-70b-instruct:free', 'FREE'),
  ('writing', 'AI Writing Assistant', 'nvidia_nim', 'meta/llama-3.3-70b-instruct', 'openrouter', 'meta-llama/llama-3.3-70b-instruct:free', 'FREE'),
  ('study', 'AI Study Assistant & Learning Centre', 'nvidia_nim', 'meta/llama-3.3-70b-instruct', 'openrouter', 'meta-llama/llama-3.3-70b-instruct:free', 'FREE'),
  ('coding', 'AI Coding Assistant', 'nvidia_nim', 'qwen/qwen2.5-coder-32b-instruct', 'openrouter', 'qwen/qwen-2.5-coder-32b-instruct', 'PREMIUM'),
  ('summarizer', 'AI Summarizer & PDF Notes', 'nvidia_nim', 'meta/llama-3.3-70b-instruct', 'openrouter', 'meta-llama/llama-3.3-70b-instruct:free', 'FREE'),
  ('resume', 'Resume Builder', 'openrouter', 'meta-llama/llama-3.3-70b-instruct:free', 'nvidia_nim', 'meta/llama-3.3-70b-instruct', 'PREMIUM'),
  ('career', 'Career Preparation Coach', 'openrouter', 'meta-llama/llama-3.3-70b-instruct:free', 'nvidia_nim', 'meta/llama-3.3-70b-instruct', 'PREMIUM'),
  ('productivity', 'Productivity & Workflow Planner', 'nvidia_nim', 'meta/llama-3.3-70b-instruct', 'openrouter', 'meta-llama/llama-3.3-70b-instruct:free', 'FREE'),
  ('image', 'AI Image Prompt & Studio Tool', 'openrouter', 'black-forest-labs/flux.1-schnell', 'nvidia_nim', 'stabilityai/stable-diffusion-3-medium', 'DIAMOND')
on conflict (tool_slug) do nothing;
