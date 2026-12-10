"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  Send,
  Sparkles,
  BookmarkPlus,
  Loader2,
  RefreshCw,
  FileText,
  Code2,
  GraduationCap,
  Briefcase,
  PenTool,
  Layers,
  Image as ImageIcon,
  MessageSquare,
} from "lucide-react";
import { ToolSlug, UserProfile } from "@/lib/types";
import { createSupabaseBrowserClient } from "@/lib/supabase-browser";

interface AiWorkspaceProps {
  profile: UserProfile | null;
  onSavedItem?: () => void;
}

const TOOL_CATALOG: Array<{
  slug: ToolSlug;
  label: string;
  placeholder: string;
  systemHint: string;
  badge: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    slug: "chat",
    label: "AI Chat Assistant",
    placeholder: "Ask BALAJI AI anything across research, strategy, or daily work...",
    systemHint: "You are BALAJI AI, an authoritative, clear, and helpful luxury AI assistant.",
    badge: "FREE",
    icon: MessageSquare,
  },
  {
    slug: "writing",
    label: "AI Writing Assistant",
    placeholder: "Describe the article, email, script, or marketing copy you want drafted...",
    systemHint: "You are BALAJI AI Writing Studio. Produce polished, structured, publication-ready writing.",
    badge: "FREE",
    icon: PenTool,
  },
  {
    slug: "study",
    label: "AI Study & Learning Centre",
    placeholder: "Paste a topic, syllabus chapter, or exam concept to break down with practice questions...",
    systemHint: "You are BALAJI AI Study Mentor. Explain concepts step-by-step and include 3 quick self-check questions.",
    badge: "FREE",
    icon: GraduationCap,
  },
  {
    slug: "summarizer",
    label: "AI Summarizer & Notes",
    placeholder: "Paste long text, lecture notes, or article content to summarize into key takeaways...",
    systemHint: "Summarize the user's text into concise executive bullet points and action items.",
    badge: "FREE",
    icon: FileText,
  },
  {
    slug: "pdf",
    label: "PDF Text & Document Utility",
    placeholder: "Paste extracted PDF text or select a .txt/.md document below to analyze or restructure...",
    systemHint: "Analyze, clean up, and structure the provided document text into clear sections.",
    badge: "FREE",
    icon: Layers,
  },
  {
    slug: "productivity",
    label: "Productivity & Workflow Planner",
    placeholder: "List your goals, deadlines, or tasks to build a prioritized schedule...",
    systemHint: "Create a realistic, prioritized daily or weekly execution plan with time blocks.",
    badge: "FREE",
    icon: Sparkles,
  },
  {
    slug: "coding",
    label: "AI Coding Assistant",
    placeholder: "Paste code to debug, explain, or ask for TypeScript/Python/SQL implementation...",
    systemHint: "You are BALAJI AI Senior Engineer. Provide clean, well-explained, production-safe code.",
    badge: "PREMIUM",
    icon: Code2,
  },
  {
    slug: "resume",
    label: "Resume Builder",
    placeholder: "Share your target job role, skills, projects, and education to craft an ATS-ready resume...",
    systemHint: "You are BALAJI AI Career Architect. Build an impactful, quantified, ATS-friendly resume.",
    badge: "PREMIUM",
    icon: Briefcase,
  },
  {
    slug: "career",
    label: "Career Preparation Coach",
    placeholder: "Enter your target role and company type for interview questions and preparation roadmap...",
    systemHint: "Provide tailored interview questions, strong answer frameworks, and a 2-week prep roadmap.",
    badge: "PREMIUM",
    icon: Briefcase,
  },
  {
    slug: "image",
    label: "AI Image Prompt & Art Director",
    placeholder: "Describe the visual scene, lighting, and style you want engineered...",
    systemHint: "Generate detailed, camera-ready image generation prompts with lighting, lens, and composition specs.",
    badge: "DIAMOND",
    icon: ImageIcon,
  },
];

interface ChatTurn {
  role: "user" | "assistant";
  content: string;
  meta?: {
    actualProvider: string;
    modelUsed: string;
    failoverUsed: boolean;
    estimatedTokens: number;
  };
}

export function AiWorkspace({ profile, onSavedItem }: AiWorkspaceProps) {
  const [selectedTool, setSelectedTool] = useState<ToolSlug>("chat");
  const [prompt, setPrompt] = useState("");
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  const activeTool =
    TOOL_CATALOG.find((t) => t.slug === selectedTool) || TOOL_CATALOG[0];

  const handleFileTextImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setPrompt((prev) =>
      `${prev ? prev + "\n\n" : ""}[File: ${file.name}]\n${text.slice(0, 6500)}`
    );
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPrompt = prompt.trim();
    if (!cleanPrompt || loading) return;

    if (!profile) {
      setErrorMsg("Please sign in with Google at the top of the page to run AI requests.");
      return;
    }

    const userTurn: ChatTurn = { role: "user", content: cleanPrompt };
    const nextTurns = [...turns, userTurn];
    setTurns(nextTurns);
    setPrompt("");
    setLoading(true);
    setErrorMsg(null);
    setSaveFeedback(null);

    try {
      const apiMessages = [
        { role: "system" as const, content: activeTool.systemHint },
        ...nextTurns.map((t) => ({ role: t.role, content: t.content })),
      ];

      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          toolSlug: activeTool.slug,
          prompt: cleanPrompt,
          messages: apiMessages,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "AI request failed.");
      }

      setTurns((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.reply,
          meta: {
            actualProvider: data.actualProvider,
            modelUsed: data.modelUsed,
            failoverUsed: Boolean(data.failoverUsed),
            estimatedTokens: Number(data.estimatedTokens || 0),
          },
        },
      ]);
    } catch (err: any) {
      setErrorMsg(err?.message || "Unable to complete AI request.");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveToWorkspace = async (content: string) => {
    if (!profile) return;
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.from("workspace_items").insert({
        user_id: profile.id,
        tool_slug: activeTool.slug,
        title: `${activeTool.label} • ${new Date().toLocaleDateString()}`,
        content: content.slice(0, 12000),
      });
      if (error) throw error;
      setSaveFeedback("Saved to your Personal Workspace.");
      onSavedItem?.();
    } catch (err: any) {
      setErrorMsg(err?.message || "Could not save item.");
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[290px_1fr]">
      {/* Tool Selector */}
      <div className="rounded-3xl border border-[#D6B36A]/25 bg-[#0B1020]/75 p-4 backdrop-blur-xl">
        <div className="mb-3 px-2 text-[11px] font-semibold tracking-[0.25em] text-[#D6B36A] uppercase">
          AI Intelligence Modules
        </div>
        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-1">
          {TOOL_CATALOG.map((tool) => {
            const Icon = tool.icon;
            const active = tool.slug === selectedTool;
            return (
              <button
                key={tool.slug}
                type="button"
                onClick={() => {
                  setSelectedTool(tool.slug);
                  setErrorMsg(null);
                  setSaveFeedback(null);
                }}
                className={`flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-left text-xs transition ${
                  active
                    ? "border border-[#D6B36A] bg-[#D6B36A]/15 text-[#FFFFFF]"
                    : "border border-transparent text-[#E7E7E7]/80 hover:bg-[#050505]/70"
                }`}
              >
                <span className="flex items-center gap-2.5 font-medium">
                  <Icon className="h-4 w-4 shrink-0 text-[#D6B36A]" />
                  <span>{tool.label}</span>
                </span>
                <span className="rounded-full border border-[#D6B36A]/35 px-2 py-0.5 text-[9px] text-[#D6B36A]">
                  {tool.badge}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Conversation & Output */}
      <div className="flex min-h-[480px] flex-col justify-between rounded-3xl border border-[#D6B36A]/25 bg-[#050505]/85 p-4 backdrop-blur-xl sm:p-6">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D6B36A]/15 pb-3">
            <div>
              <h3 className="text-base font-bold text-[#FFFFFF]">{activeTool.label}</h3>
              <p className="text-[11px] text-[#E7E7E7]/65">
                Routed securely via NVIDIA NIM & OpenRouter automatic failover engine
              </p>
            </div>
            {turns.length > 0 && (
              <button
                type="button"
                onClick={() => setTurns([])}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E7E7]/20 px-3 py-1 text-[11px] text-[#E7E7E7]/80 hover:border-[#D6B36A]"
              >
                <RefreshCw className="h-3 w-3" />
                Clear Thread
              </button>
            )}
          </div>

          <div className="mt-4 max-h-[360px] space-y-4 overflow-y-auto pr-1">
            {turns.length === 0 && (
              <div className="rounded-2xl border border-dashed border-[#D6B36A]/25 bg-[#0B1020]/40 p-6 text-center text-xs text-[#E7E7E7]/70">
                Select any module on the left and enter your prompt below to run a real multi-provider AI query.
              </div>
            )}

            {turns.map((turn, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`rounded-2xl p-4 text-xs leading-relaxed sm:text-sm ${
                  turn.role === "user"
                    ? "ml-auto max-w-[88%] border border-[#D6B36A]/35 bg-[#0B1020] text-[#FFFFFF]"
                    : "border border-[#FFFFFF]/10 bg-[#0B1020]/55 text-[#E7E7E7]"
                }`}
              >
                <div className="whitespace-pre-wrap">{turn.content}</div>

                {turn.role === "assistant" && turn.meta && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#FFFFFF]/10 pt-2.5 text-[10px] text-[#D6B36A]">
                    <span>
                      Provider: <strong>{turn.meta.actualProvider}</strong> • Model:{" "}
                      <strong>{turn.meta.modelUsed}</strong>
                      {turn.meta.failoverUsed ? " (Auto-Failover)" : ""} • ~
                      {turn.meta.estimatedTokens} tokens
                    </span>
                    <button
                      type="button"
                      onClick={() => handleSaveToWorkspace(turn.content)}
                      className="inline-flex items-center gap-1 rounded-full border border-[#D6B36A]/40 px-2.5 py-0.5 text-[10px] text-[#D6B36A] hover:bg-[#D6B36A] hover:text-[#050505]"
                    >
                      <BookmarkPlus className="h-3 w-3" />
                      Save Project
                    </button>
                  </div>
                )}
              </motion.div>
            ))}

            {loading && (
              <div className="flex items-center gap-3 rounded-2xl border border-[#D6B36A]/30 bg-[#0B1020]/70 p-4 text-xs text-[#D6B36A]">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>BALAJI AI neural router is generating your response...</span>
              </div>
            )}
          </div>
        </div>

        <div className="mt-4 pt-3">
          {errorMsg && (
            <div className="mb-3 rounded-xl border border-red-500/40 bg-red-950/40 px-3 py-2 text-xs text-red-200">
              {errorMsg}
            </div>
          )}
          {saveFeedback && (
            <div className="mb-3 rounded-xl border border-[#D6B36A]/40 bg-[#D6B36A]/10 px-3 py-2 text-xs text-[#D6B36A]">
              {saveFeedback}
            </div>
          )}

          <form onSubmit={handleSend} className="space-y-2.5">
            <textarea
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={activeTool.placeholder}
              className="w-full rounded-2xl border border-[#D6B36A]/30 bg-[#0B1020]/80 p-3 text-xs text-[#FFFFFF] placeholder-[#E7E7E7]/45 focus:border-[#D6B36A] focus:outline-none sm:text-sm"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="cursor-pointer rounded-full border border-[#E7E7E7]/20 px-3 py-1.5 text-[11px] text-[#E7E7E7]/80 hover:border-[#D6B36A]">
                Attach .txt / .md file
                <input
                  type="file"
                  accept=".txt,.md,.csv,.json"
                  onChange={handleFileTextImport}
                  className="hidden"
                />
              </label>

              <button
                type="submit"
                disabled={loading || !prompt.trim()}
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#D6B36A] to-[#E9CA88] px-5 py-2 text-xs font-bold text-[#050505] transition hover:brightness-110 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                {loading ? "Generating..." : "Run BALAJI AI"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
