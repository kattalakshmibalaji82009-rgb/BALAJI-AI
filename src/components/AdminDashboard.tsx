"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ShieldCheck,
  KeyRound,
  Activity,
  Users,
  Sliders,
  CreditCard,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import {
  AiProviderConfig,
  SubscriptionPlanInfo,
  ToolRoutingRule,
} from "@/lib/types";

export function AdminDashboard() {
  const [providers, setProviders] = useState<AiProviderConfig[]>([]);
  const [routingRules, setRoutingRules] = useState<ToolRoutingRule[]>([]);
  const [plans, setPlans] = useState<SubscriptionPlanInfo[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [usageLogs, setUsageLogs] = useState<any[]>([]);
  const [apiKeyInputs, setApiKeyInputs] = useState<Record<string, string>>({});
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const loadAdminData = useCallback(async () => {
    const res = await fetch("/api/admin/config");
    const data = await res.json();
    if (res.ok) {
      setProviders(data.providers || []);
      setRoutingRules(data.routingRules || []);
      setPlans(data.plans || []);
      setUsers(data.users || []);
      setUsageLogs(data.usageLogs || []);
    } else {
      setStatusBanner(data.error || "Unable to load administrator data.");
    }
  }, []);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleSaveProvider = async (provider: AiProviderConfig) => {
    setBusyKey(provider.provider_key);
    setStatusBanner(null);
    try {
      const res = await fetch("/api/admin/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_provider",
          ...provider,
          api_key: apiKeyInputs[provider.provider_key] || "",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed.");
      setApiKeyInputs((prev) => ({ ...prev, [provider.provider_key]: "" }));
      setStatusBanner(`Saved encrypted settings for ${provider.display_name}.`);
      await loadAdminData();
    } catch (err: any) {
      setStatusBanner(err?.message || "Error saving provider.");
    } finally {
      setBusyKey(null);
    }
  };

  const handleTestProvider = async (providerKey: string) => {
    setBusyKey(`test_${providerKey}`);
    setStatusBanner(null);
    try {
      const res = await fetch("/api/admin/test-provider", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider_key: providerKey }),
      });
      const data = await res.json();
      setStatusBanner(data.message || "Test completed.");
      await loadAdminData();
    } catch (err: any) {
      setStatusBanner(err?.message || "Connection test failed.");
    } finally {
      setBusyKey(null);
    }
  };

  const handleSaveRule = async (rule: ToolRoutingRule) => {
    setBusyKey(rule.tool_slug);
    try {
      const res = await fetch("/api/admin/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "save_routing_rule", ...rule }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setStatusBanner(`Updated routing rule for ${rule.tool_label}.`);
    } catch (err: any) {
      setStatusBanner(err?.message || "Failed to update routing rule.");
    } finally {
      setBusyKey(null);
    }
  };

  const handleSavePlan = async (plan: SubscriptionPlanInfo) => {
    setBusyKey(plan.plan_code);
    try {
      const res = await fetch("/api/admin/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "save_plan", ...plan }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setStatusBanner(`Updated ${plan.plan_code} plan pricing & limits.`);
    } catch (err: any) {
      setStatusBanner(err?.message || "Failed to update plan.");
    } finally {
      setBusyKey(null);
    }
  };

  const handleUpdateUser = async (userRow: any) => {
    setBusyKey(userRow.id);
    try {
      const res = await fetch("/api/admin/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_user",
          target_user_id: userRow.id,
          role: userRow.role,
          plan: userRow.plan,
          monthly_token_limit: userRow.monthly_token_limit,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setStatusBanner(`Updated account settings for ${userRow.email}.`);
    } catch (err: any) {
      setStatusBanner(err?.message || "Failed to update user.");
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6">
      <div className="rounded-3xl border border-[#D6B36A]/40 bg-gradient-to-r from-[#141007] via-[#0B1020] to-[#050505] p-6">
        <div className="flex items-center gap-2 text-xs font-bold tracking-[0.25em] text-[#D6B36A] uppercase">
          <ShieldCheck className="h-4 w-4" />
          Administrator Command Console
        </div>
        <h1 className="mt-2 text-2xl font-bold text-[#FFFFFF] sm:text-3xl">
          BALAJI AI Infrastructure & Governance
        </h1>
        <p className="mt-1 text-xs text-[#E7E7E7]/75">
          All API keys are AES-256-GCM encrypted server-side. Strictly two roles exist: Administrator and Viewer.
        </p>
      </div>

      {statusBanner && (
        <div className="rounded-2xl border border-[#D6B36A]/45 bg-[#0B1020] px-4 py-3 text-xs text-[#D6B36A]">
          {statusBanner}
        </div>
      )}

      {/* KPI Summary */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <div className="rounded-2xl border border-[#D6B36A]/25 bg-[#0B1020]/80 p-4">
          <div className="text-[11px] text-[#E7E7E7]/65 uppercase">Total Users</div>
          <div className="mt-1 text-2xl font-bold text-[#FFFFFF]">{users.length}</div>
        </div>
        <div className="rounded-2xl border border-[#D6B36A]/25 bg-[#0B1020]/80 p-4">
          <div className="text-[11px] text-[#E7E7E7]/65 uppercase">Active Providers</div>
          <div className="mt-1 text-2xl font-bold text-[#D6B36A]">
            {providers.filter((p) => p.is_enabled).length} / {providers.length}
          </div>
        </div>
        <div className="rounded-2xl border border-[#D6B36A]/25 bg-[#0B1020]/80 p-4">
          <div className="text-[11px] text-[#E7E7E7]/65 uppercase">Recent AI Requests</div>
          <div className="mt-1 text-2xl font-bold text-[#FFFFFF]">{usageLogs.length}</div>
        </div>
        <div className="rounded-2xl border border-[#D6B36A]/25 bg-[#0B1020]/80 p-4">
          <div className="text-[11px] text-[#E7E7E7]/65 uppercase">Auto-Failovers</div>
          <div className="mt-1 text-2xl font-bold text-[#D6B36A]">
            {usageLogs.filter((l) => l.failover_used).length}
          </div>
        </div>
      </div>

      {/* AI Provider & API Key Vault */}
      <section className="space-y-4 rounded-3xl border border-[#D6B36A]/25 bg-[#050505]/90 p-6">
        <div className="flex items-center gap-2">
          <KeyRound className="h-5 w-5 text-[#D6B36A]" />
          <h2 className="text-lg font-bold text-[#FFFFFF]">
            AI Providers & Encrypted API Keys
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {providers.map((provider, idx) => (
            <div
              key={provider.provider_key}
              className="space-y-3 rounded-2xl border border-[#FFFFFF]/12 bg-[#0B1020]/75 p-4 text-xs"
            >
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-sm font-bold text-[#FFFFFF]">
                    {provider.display_name}
                  </span>
                  <span className="ml-2 text-[10px] text-[#D6B36A]">
                    ({provider.provider_key})
                  </span>
                </div>
                <label className="flex items-center gap-1.5 text-xs text-[#E7E7E7]">
                  <input
                    type="checkbox"
                    checked={provider.is_enabled}
                    onChange={(e) => {
                      const updated = [...providers];
                      updated[idx] = { ...provider, is_enabled: e.target.checked };
                      setProviders(updated);
                    }}
                  />
                  Enabled
                </label>
              </div>

              <div className="flex items-center gap-2 text-[11px]">
                {provider.has_api_key ? (
                  <span className="inline-flex items-center gap-1 text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Encrypted API key stored
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-amber-300">
                    <AlertTriangle className="h-3.5 w-3.5" /> No API key saved yet
                  </span>
                )}
                <span className="text-[#E7E7E7]/50">
                  • Status: {provider.last_test_status || "untested"}
                </span>
              </div>

              <input
                type="password"
                placeholder="Paste new API key to encrypt & store (leave blank to keep existing)"
                value={apiKeyInputs[provider.provider_key] || ""}
                onChange={(e) =>
                  setApiKeyInputs((prev) => ({
                    ...prev,
                    [provider.provider_key]: e.target.value,
                  }))
                }
                className="w-full rounded-xl border border-[#D6B36A]/25 bg-[#050505] px-3 py-2 text-xs text-[#FFFFFF]"
              />

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  value={provider.base_url}
                  onChange={(e) => {
                    const updated = [...providers];
                    updated[idx] = { ...provider, base_url: e.target.value };
                    setProviders(updated);
                  }}
                  placeholder="Base URL"
                  className="rounded-xl border border-[#FFFFFF]/15 bg-[#050505] px-3 py-2 text-xs text-[#FFFFFF]"
                />
                <input
                  type="text"
                  value={provider.default_model}
                  onChange={(e) => {
                    const updated = [...providers];
                    updated[idx] = { ...provider, default_model: e.target.value };
                    setProviders(updated);
                  }}
                  placeholder="Default Model ID"
                  className="rounded-xl border border-[#FFFFFF]/15 bg-[#050505] px-3 py-2 text-xs text-[#FFFFFF]"
                />
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  disabled={busyKey === provider.provider_key}
                  onClick={() => handleSaveProvider(provider)}
                  className="rounded-xl bg-[#D6B36A] px-3.5 py-1.5 text-xs font-bold text-[#050505]"
                >
                  Save & Encrypt
                </button>
                <button
                  type="button"
                  disabled={busyKey === `test_${provider.provider_key}`}
                  onClick={() => handleTestProvider(provider.provider_key)}
                  className="rounded-xl border border-[#D6B36A]/45 px-3.5 py-1.5 text-xs text-[#D6B36A]"
                >
                  Test Connection
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Automatic Model Switching Rules */}
      <section className="space-y-4 rounded-3xl border border-[#D6B36A]/25 bg-[#050505]/90 p-6">
        <div className="flex items-center gap-2">
          <Sliders className="h-5 w-5 text-[#D6B36A]" />
          <h2 className="text-lg font-bold text-[#FFFFFF]">
            Tool Model Routing & Auto-Failover (NVIDIA NIM ↔ OpenRouter)
          </h2>
        </div>

        <div className="space-y-3">
          {routingRules.map((rule, idx) => (
            <div
              key={rule.tool_slug}
              className="grid items-center gap-2 rounded-2xl border border-[#FFFFFF]/10 bg-[#0B1020]/65 p-3 text-xs md:grid-cols-6"
            >
              <div className="font-semibold text-[#FFFFFF]">{rule.tool_label}</div>
              <input
                type="text"
                value={rule.primary_provider_key}
                onChange={(e) => {
                  const next = [...routingRules];
                  next[idx] = { ...rule, primary_provider_key: e.target.value };
                  setRoutingRules(next);
                }}
                className="rounded-lg border border-[#FFFFFF]/15 bg-[#050505] px-2.5 py-1.5 text-[#FFFFFF]"
              />
              <input
                type="text"
                value={rule.primary_model_id}
                onChange={(e) => {
                  const next = [...routingRules];
                  next[idx] = { ...rule, primary_model_id: e.target.value };
                  setRoutingRules(next);
                }}
                className="rounded-lg border border-[#FFFFFF]/15 bg-[#050505] px-2.5 py-1.5 text-[#FFFFFF]"
              />
              <input
                type="text"
                value={rule.fallback_provider_key}
                onChange={(e) => {
                  const next = [...routingRules];
                  next[idx] = { ...rule, fallback_provider_key: e.target.value };
                  setRoutingRules(next);
                }}
                className="rounded-lg border border-[#FFFFFF]/15 bg-[#050505] px-2.5 py-1.5 text-[#FFFFFF]"
              />
              <input
                type="text"
                value={rule.fallback_model_id}
                onChange={(e) => {
                  const next = [...routingRules];
                  next[idx] = { ...rule, fallback_model_id: e.target.value };
                  setRoutingRules(next);
                }}
                className="rounded-lg border border-[#FFFFFF]/15 bg-[#050505] px-2.5 py-1.5 text-[#FFFFFF]"
              />
              <button
                type="button"
                disabled={busyKey === rule.tool_slug}
                onClick={() => handleSaveRule(rule)}
                className="rounded-lg bg-[#D6B36A] px-3 py-1.5 font-bold text-[#050505]"
              >
                Save Rule
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Subscription Pricing & Token Limits */}
      <section className="space-y-4 rounded-3xl border border-[#D6B36A]/25 bg-[#050505]/90 p-6">
        <div className="flex items-center gap-2">
          <CreditCard className="h-5 w-5 text-[#D6B36A]" />
          <h2 className="text-lg font-bold text-[#FFFFFF]">
            Subscription Plans & Limits
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {plans.map((plan, idx) => (
            <div
              key={plan.plan_code}
              className="space-y-2.5 rounded-2xl border border-[#FFFFFF]/10 bg-[#0B1020]/70 p-4 text-xs"
            >
              <div className="font-bold tracking-widest text-[#D6B36A]">
                {plan.plan_code}
              </div>
              <label className="block text-[#E7E7E7]/70">
                Price (INR)
                <input
                  type="number"
                  value={plan.price_inr}
                  onChange={(e) => {
                    const next = [...plans];
                    next[idx] = { ...plan, price_inr: Number(e.target.value) };
                    setPlans(next);
                  }}
                  className="mt-1 w-full rounded-lg border border-[#FFFFFF]/15 bg-[#050505] px-2.5 py-1.5 text-[#FFFFFF]"
                />
              </label>
              <label className="block text-[#E7E7E7]/70">
                Monthly Token Limit
                <input
                  type="number"
                  value={plan.monthly_token_limit}
                  onChange={(e) => {
                    const next = [...plans];
                    next[idx] = {
                      ...plan,
                      monthly_token_limit: Number(e.target.value),
                    };
                    setPlans(next);
                  }}
                  className="mt-1 w-full rounded-lg border border-[#FFFFFF]/15 bg-[#050505] px-2.5 py-1.5 text-[#FFFFFF]"
                />
              </label>
              <button
                type="button"
                disabled={busyKey === plan.plan_code}
                onClick={() => handleSavePlan(plan)}
                className="w-full rounded-lg bg-[#D6B36A] py-1.5 font-bold text-[#050505]"
              >
                Save {plan.plan_code}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* User Role Management (Strictly Administrator & Viewer) */}
      <section className="space-y-4 rounded-3xl border border-[#D6B36A]/25 bg-[#050505]/90 p-6">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-[#D6B36A]" />
          <h2 className="text-lg font-bold text-[#FFFFFF]">
            User Accounts (Administrator & Viewer Roles Only)
          </h2>
        </div>

        <div className="space-y-2.5">
          {users.map((u, idx) => (
            <div
              key={u.id}
              className="grid items-center gap-2 rounded-2xl border border-[#FFFFFF]/10 bg-[#0B1020]/65 p-3 text-xs md:grid-cols-5"
            >
              <div className="truncate font-medium text-[#FFFFFF]">{u.email}</div>
              <select
                value={u.role}
                onChange={(e) => {
                  const next = [...users];
                  next[idx] = { ...u, role: e.target.value };
                  setUsers(next);
                }}
                className="rounded-lg border border-[#FFFFFF]/15 bg-[#050505] px-2.5 py-1.5 text-[#FFFFFF]"
              >
                <option value="viewer">viewer</option>
                <option value="administrator">administrator</option>
              </select>
              <select
                value={u.plan}
                onChange={(e) => {
                  const next = [...users];
                  next[idx] = { ...u, plan: e.target.value };
                  setUsers(next);
                }}
                className="rounded-lg border border-[#FFFFFF]/15 bg-[#050505] px-2.5 py-1.5 text-[#FFFFFF]"
              >
                <option value="FREE">FREE</option>
                <option value="PREMIUM">PREMIUM</option>
                <option value="DIAMOND">DIAMOND</option>
              </select>
              <input
                type="number"
                value={u.monthly_token_limit}
                onChange={(e) => {
                  const next = [...users];
                  next[idx] = {
                    ...u,
                    monthly_token_limit: Number(e.target.value),
                  };
                  setUsers(next);
                }}
                className="rounded-lg border border-[#FFFFFF]/15 bg-[#050505] px-2.5 py-1.5 text-[#FFFFFF]"
              />
              <button
                type="button"
                disabled={busyKey === u.id}
                onClick={() => handleUpdateUser(u)}
                className="rounded-lg bg-[#D6B36A] px-3 py-1.5 font-bold text-[#050505]"
              >
                Update User
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Live Routing Audit Logs */}
      <section className="space-y-3 rounded-3xl border border-[#D6B36A]/25 bg-[#050505]/90 p-6">
        <div className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-[#D6B36A]" />
          <h2 className="text-lg font-bold text-[#FFFFFF]">
            Recent AI Routing & Failover Audit Log
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-[#E7E7E7]/85">
            <thead>
              <tr className="border-b border-[#FFFFFF]/10 text-[11px] text-[#D6B36A] uppercase">
                <th className="py-2 pr-3">Tool</th>
                <th className="py-2 pr-3">Provider Used</th>
                <th className="py-2 pr-3">Model</th>
                <th className="py-2 pr-3">Failover</th>
                <th className="py-2 pr-3">Tokens</th>
                <th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {usageLogs.map((log) => (
                <tr key={log.id} className="border-b border-[#FFFFFF]/5">
                  <td className="py-2 pr-3">{log.tool_slug}</td>
                  <td className="py-2 pr-3">{log.actual_provider}</td>
                  <td className="py-2 pr-3">{log.model_used}</td>
                  <td className="py-2 pr-3">{log.failover_used ? "Yes" : "No"}</td>
                  <td className="py-2 pr-3">{log.tokens_estimated}</td>
                  <td className="py-2">{log.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
