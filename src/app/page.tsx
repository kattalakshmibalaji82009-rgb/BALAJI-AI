"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  BrainCircuit,
  GraduationCap,
  Briefcase,
  Zap,
  ShieldCheck,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import { DiamondScene } from "@/components/DiamondScene";
import { DiamondIntro } from "@/components/DiamondIntro";
import { GoldenParticleUniverse } from "@/components/GoldenParticleUniverse";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { AiWorkspace } from "@/components/AiWorkspace";
import { SubscriptionCards } from "@/components/SubscriptionCards";
import { createSupabaseBrowserClient } from "@/lib/supabase-browser";
import { SubscriptionPlanInfo, UserProfile } from "@/lib/types";

const CENTRES = [
  {
    title: "AI Intelligence Centre",
    subtitle: "Multi-Provider Neural Core",
    description:
      "AI Chat, Writing Studio, Summarizer, and Image Prompt Director backed by automatic NVIDIA NIM and OpenRouter failover.",
    icon: BrainCircuit,
  },
  {
    title: "Student Learning Centre",
    subtitle: "Structured Academic Mastery",
    description:
      "Step-by-step concept breakdowns, exam revision drills, and lecture note synthesis built for deep comprehension.",
    icon: GraduationCap,
  },
  {
    title: "Career & Professional Centre",
    subtitle: "Executive Growth Engine",
    description:
      "ATS-optimized Resume Builder, role-specific interview preparation, and technical coding assistance.",
    icon: Briefcase,
  },
  {
    title: "Productivity Centre",
    subtitle: "High-Velocity Execution",
    description:
      "Document & PDF text restructuring, workflow planning, and a persistent personal workspace for saved projects.",
    icon: Zap,
  },
];

export default function HomePage() {
  const [showIntro, setShowIntro] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [plans, setPlans] = useState<SubscriptionPlanInfo[]>([]);

  const loadSessionAndPlans = async () => {
    try {
      const supabase = createSupabaseBrowserClient();
      const [{ data: authData }, { data: planRows }] = await Promise.all([
        supabase.auth.getUser(),
        supabase.from("subscription_plans").select("*").order("price_inr", { ascending: true }),
      ]);

      if (planRows) {
        setPlans(planRows as SubscriptionPlanInfo[]);
      }

      if (authData?.user) {
        const { data: prof } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", authData.user.id)
          .maybeSingle();
        if (prof) setProfile(prof as UserProfile);
      } else {
        setProfile(null);
      }
    } catch {
      // Allow public storefront rendering before Supabase env vars are attached
    }
  };

  useEffect(() => {
    const alreadyPlayed = window.sessionStorage.getItem("balaji_intro_seen");
    if (!alreadyPlayed) {
      setShowIntro(true);
    }
    loadSessionAndPlans();
  }, []);

  const handleIntroComplete = () => {
    window.sessionStorage.setItem("balaji_intro_seen", "1");
    setShowIntro(false);
  };

  const handleReplayIntro = () => {
    setShowIntro(true);
  };

  return (
    <div className="relative min-h-screen bg-[#050505] text-[#E7E7E7]">
      <GoldenParticleUniverse particleCount={150} />
      <DiamondIntro open={showIntro} onComplete={handleIntroComplete} />
      <Navbar profile={profile} onReplayIntro={handleReplayIntro} />

      <main className="relative z-10">
        {/* Hero Section */}
        <section className="mx-auto grid max-w-7xl items-center gap-10 px-4 pt-10 pb-16 sm:px-6 lg:grid-cols-2 lg:pt-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65 }}
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-[#D6B36A]/40 bg-[#0B1020]/85 px-3.5 py-1.5 text-[11px] font-semibold tracking-[0.25em] text-[#D6B36A] uppercase">
              <Sparkles className="h-3.5 w-3.5" />
              Sovereign 3D AI Platform
            </div>

            <h1 className="mt-5 bg-gradient-to-r from-[#FFFFFF] via-[#F4E3BC] to-[#D6B36A] bg-clip-text text-4xl font-extrabold tracking-[0.14em] text-transparent sm:text-6xl">
              BALAJI AI
            </h1>

            <p className="mt-3 text-sm font-semibold tracking-[0.28em] text-[#D6B36A] uppercase sm:text-base">
              INTELLIGENCE WITHOUT LIMITS
            </p>

            <p className="mt-5 max-w-xl text-sm leading-relaxed text-[#E7E7E7]/80 sm:text-base">
              Experience a crystal-engineered AI workspace combining interactive 3D precision, multi-provider automatic routing across NVIDIA NIM and OpenRouter, and dedicated centres for learning, career acceleration, and productivity.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#D6B36A] to-[#EAD092] px-6 py-3 text-xs font-bold tracking-wider text-[#050505] uppercase transition hover:brightness-110"
              >
                Open AI Workspace
                <ArrowRight className="h-4 w-4" />
              </Link>

              <Link
                href="/#plans"
                className="rounded-full border border-[#D6B36A]/45 bg-[#0B1020]/70 px-6 py-3 text-xs font-semibold tracking-wider text-[#FFFFFF] uppercase transition hover:border-[#D6B36A]"
              >
                Explore Plans
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.75 }}
          >
            <DiamondScene heightClass="h-[340px] sm:h-[430px]" />
          </motion.div>
        </section>

        {/* Four Specialized Centres */}
        <section id="centres" className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <div className="mb-10 text-center">
            <p className="text-xs tracking-[0.3em] text-[#D6B36A] uppercase">
              Integrated Ecosystems
            </p>
            <h2 className="mt-2 text-2xl font-bold text-[#FFFFFF] sm:text-4xl">
              Four Specialized Intelligence Centres
            </h2>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {CENTRES.map((centre, index) => {
              const Icon = centre.icon;
              return (
                <motion.div
                  key={centre.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.45, delay: index * 0.08 }}
                  className="rounded-3xl border border-[#D6B36A]/25 bg-gradient-to-b from-[#0B1020]/85 to-[#050505]/95 p-6 backdrop-blur-xl transition hover:-translate-y-1 hover:border-[#D6B36A]/65"
                >
                  <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-[#D6B36A]/40 bg-[#D6B36A]/10 text-[#D6B36A]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="mt-4 text-[10px] font-semibold tracking-[0.2em] text-[#D6B36A] uppercase">
                    {centre.subtitle}
                  </div>
                  <h3 className="mt-1 text-base font-bold text-[#FFFFFF]">
                    {centre.title}
                  </h3>
                  <p className="mt-2.5 text-xs leading-relaxed text-[#E7E7E7]/75">
                    {centre.description}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* Interactive AI Studio Preview */}
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <div className="mb-8">
            <p className="text-xs tracking-[0.3em] text-[#D6B36A] uppercase">
              Live Multi-Provider Studio
            </p>
            <h2 className="mt-2 text-2xl font-bold text-[#FFFFFF] sm:text-3xl">
              Run BALAJI AI Tools
            </h2>
          </div>
          <AiWorkspace profile={profile} onSavedItem={loadSessionAndPlans} />
        </section>

        {/* Subscription Plans */}
        <SubscriptionCards
          plans={plans}
          profile={profile}
          onPlanUpdated={loadSessionAndPlans}
        />

        {/* Why Choose BALAJI AI */}
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <div className="rounded-3xl border border-[#D6B36A]/30 bg-gradient-to-r from-[#0B1020]/90 via-[#050505] to-[#0B1020]/90 p-8 sm:p-10">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.25em] text-[#D6B36A] uppercase">
              <ShieldCheck className="h-4 w-4" />
              Enterprise Security & Failover
            </div>
            <h2 className="mt-2 text-2xl font-bold text-[#FFFFFF] sm:text-3xl">
              Why Choose BALAJI AI
            </h2>
            <div className="mt-6 grid gap-6 text-xs leading-relaxed text-[#E7E7E7]/80 sm:grid-cols-3 sm:text-sm">
              <div>
                <strong className="block text-[#FFFFFF]">
                  Encrypted Server-Side Vault
                </strong>
                All provider keys are encrypted with AES-256-GCM and never exposed to client browsers.
              </div>
              <div>
                <strong className="block text-[#FFFFFF]">
                  Automatic Provider Failover
                </strong>
                If NVIDIA NIM encounters an outage or rate limit, requests seamlessly switch to OpenRouter.
              </div>
              <div>
                <strong className="block text-[#FFFFFF]">
                  Strict Two-Role Governance
                </strong>
                Database Row Level Security enforces clear separation between Administrator and Viewer accounts.
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
