"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Trash2, FolderKanban, Sparkles } from "lucide-react";
import { SubscriptionPlanInfo, UserProfile } from "@/lib/types";
import { createSupabaseBrowserClient } from "@/lib/supabase-browser";
import { AiWorkspace } from "./AiWorkspace";
import { SubscriptionCards } from "./SubscriptionCards";

interface ViewerDashboardProps {
  initialProfile: UserProfile;
  plans: SubscriptionPlanInfo[];
}

interface WorkspaceItem {
  id: string;
  tool_slug: string;
  title: string;
  content: string;
  created_at: string;
}

export function ViewerDashboard({ initialProfile, plans }: ViewerDashboardProps) {
  const [profile, setProfile] = useState<UserProfile>(initialProfile);
  const [savedItems, setSavedItems] = useState<WorkspaceItem[]>([]);

  const loadWorkspaceData = useCallback(async () => {
    const supabase = createSupabaseBrowserClient();
    const [{ data: freshProfile }, { data: items }] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", initialProfile.id).single(),
      supabase
        .from("workspace_items")
        .select("*")
        .eq("user_id", initialProfile.id)
        .order("created_at", { ascending: false })
        .limit(20),
    ]);

    if (freshProfile) setProfile(freshProfile as UserProfile);
    if (items) setSavedItems(items as WorkspaceItem[]);
  }, [initialProfile.id]);

  useEffect(() => {
    loadWorkspaceData();
  }, [loadWorkspaceData]);

  const handleDeleteItem = async (id: string) => {
    const supabase = createSupabaseBrowserClient();
    await supabase.from("workspace_items").delete().eq("id", id);
    setSavedItems((prev) => prev.filter((item) => item.id !== id));
  };

  const usagePercent = Math.min(
    100,
    Math.round(
      (Number(profile.monthly_tokens_used || 0) /
        Math.max(1, Number(profile.monthly_token_limit || 25000))) *
        100
    )
  );

  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-8 sm:px-6">
      {/* Header & Quota */}
      <div className="rounded-3xl border border-[#D6B36A]/30 bg-gradient-to-r from-[#0B1020] via-[#050505] to-[#0B1020] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D6B36A]/40 bg-[#D6B36A]/10 px-3 py-1 text-[10px] font-semibold tracking-widest text-[#D6B36A] uppercase">
              <Sparkles className="h-3 w-3" />
              Role: {profile.role} • Plan: {profile.plan}
            </span>
            <h1 className="mt-2 text-2xl font-bold text-[#FFFFFF] sm:text-3xl">
              Welcome, {profile.full_name || profile.email}
            </h1>
          </div>

          <div className="w-full max-w-xs">
            <div className="flex justify-between text-xs text-[#E7E7E7]/80">
              <span>Monthly Token Usage</span>
              <span>
                {profile.monthly_tokens_used.toLocaleString()} /{" "}
                {profile.monthly_token_limit.toLocaleString()}
              </span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#FFFFFF]/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#D6B36A] to-[#FFFFFF]"
                style={{ width: `${usagePercent}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Main AI Workspace */}
      <AiWorkspace profile={profile} onSavedItem={loadWorkspaceData} />

      {/* Personal Saved Projects */}
      <div className="rounded-3xl border border-[#D6B36A]/25 bg-[#0B1020]/65 p-6">
        <div className="mb-4 flex items-center gap-2">
          <FolderKanban className="h-5 w-5 text-[#D6B36A]" />
          <h2 className="text-lg font-bold text-[#FFFFFF]">
            Personal Workspace & Saved Projects
          </h2>
        </div>

        {savedItems.length === 0 ? (
          <p className="text-xs text-[#E7E7E7]/65">
            No saved projects yet. Generate any response above and tap &ldquo;Save Project&rdquo; to store it here.
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {savedItems.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-[#FFFFFF]/10 bg-[#050505]/85 p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-[#D6B36A]">
                      {item.title}
                    </div>
                    <div className="text-[10px] text-[#E7E7E7]/50 uppercase">
                      Module: {item.tool_slug}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteItem(item.id)}
                    aria-label="Delete saved item"
                    className="rounded-lg p-1.5 text-[#E7E7E7]/50 hover:bg-red-950/40 hover:text-red-300"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <p className="mt-2.5 line-clamp-4 whitespace-pre-wrap text-xs text-[#E7E7E7]/80">
                  {item.content}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Upgrade Plans */}
      <SubscriptionCards
        plans={plans}
        profile={profile}
        onPlanUpdated={loadWorkspaceData}
      />
    </div>
  );
}
