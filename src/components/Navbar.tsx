"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X, Sparkles, LayoutDashboard, ShieldCheck, LogOut } from "lucide-react";
import { UserProfile } from "@/lib/types";
import { createSupabaseBrowserClient } from "@/lib/supabase-browser";

interface NavbarProps {
  profile: UserProfile | null;
  onReplayIntro?: () => void;
}

export function Navbar({ profile, onReplayIntro }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingIn, setSigningIn] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleGoogleSignIn = async () => {
    try {
      setSigningIn(true);
      const supabase = createSupabaseBrowserClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=/dashboard`;
      await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo },
      });
    } catch {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    window.location.href = "/";
  };

  return (
    <header
      className={`sticky top-0 z-40 w-full transition-all duration-300 ${
        scrolled
          ? "border-b border-[#D6B36A]/25 bg-[#050505]/80 backdrop-blur-xl"
          : "border-b border-transparent bg-[#050505]/40 backdrop-blur-md"
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 rotate-45 items-center justify-center border border-[#D6B36A] bg-[#D6B36A]/10">
            <span className="-rotate-45 text-xs font-bold text-[#D6B36A]">B</span>
          </span>
          <div>
            <div className="text-sm font-bold tracking-[0.2em] text-[#FFFFFF]">
              BALAJI AI
            </div>
            <div className="hidden text-[9px] tracking-[0.22em] text-[#D6B36A] uppercase sm:block">
              INTELLIGENCE WITHOUT LIMITS
            </div>
          </div>
        </Link>

        <nav className="hidden items-center gap-6 text-xs font-medium tracking-wider text-[#E7E7E7]/85 uppercase md:flex">
          <Link href="/#centres" className="hover:text-[#D6B36A]">
            Centres
          </Link>
          <Link href="/#plans" className="hover:text-[#D6B36A]">
            Plans
          </Link>
          <Link href="/dashboard" className="hover:text-[#D6B36A]">
            Viewer Workspace
          </Link>
          {profile?.role === "administrator" && (
            <Link href="/admin" className="text-[#D6B36A] hover:text-[#FFFFFF]">
              Admin Control
            </Link>
          )}
          {onReplayIntro && (
            <button
              type="button"
              onClick={onReplayIntro}
              className="rounded-full border border-[#D6B36A]/35 px-3 py-1 text-[11px] text-[#D6B36A] hover:bg-[#D6B36A]/10"
            >
              3D Intro
            </button>
          )}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {profile ? (
            <>
              <span className="rounded-full border border-[#D6B36A]/35 bg-[#0B1020] px-3 py-1 text-[11px] text-[#D6B36A] uppercase">
                {profile.role} • {profile.plan}
              </span>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E7E7]/20 px-3.5 py-1.5 text-xs text-[#E7E7E7] hover:border-[#D6B36A]"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={signingIn}
              onClick={handleGoogleSignIn}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#D6B36A] to-[#E7C882] px-4 py-2 text-xs font-semibold text-[#050505] transition hover:brightness-110 disabled:opacity-60"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {signingIn ? "Connecting..." : "Sign in with Google"}
            </button>
          )}
        </div>

        <button
          type="button"
          aria-label="Toggle menu"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#D6B36A]/30 bg-[#0B1020]/80 text-[#D6B36A] md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#D6B36A]/20 bg-[#050505]/95 px-4 py-4 backdrop-blur-xl md:hidden">
          <div className="flex flex-col gap-3 text-sm text-[#E7E7E7]">
            <Link
              href="/#centres"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 hover:bg-[#0B1020]"
            >
              AI, Student, Career & Productivity Centres
            </Link>
            <Link
              href="/#plans"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 hover:bg-[#0B1020]"
            >
              Subscription Plans (FREE / PREMIUM / DIAMOND)
            </Link>
            <Link
              href="/dashboard"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-[#D6B36A] hover:bg-[#0B1020]"
            >
              <LayoutDashboard className="h-4 w-4" />
              Viewer Workspace
            </Link>
            {profile?.role === "administrator" && (
              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-[#D6B36A] hover:bg-[#0B1020]"
              >
                <ShieldCheck className="h-4 w-4" />
                Administrator Dashboard
              </Link>
            )}
            {onReplayIntro && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onReplayIntro();
                }}
                className="rounded-lg border border-[#D6B36A]/30 px-3 py-2 text-left text-xs tracking-wider text-[#D6B36A] uppercase"
              >
                Replay 3D Diamond Intro
              </button>
            )}
            <div className="pt-2">
              {profile ? (
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="w-full rounded-xl border border-[#E7E7E7]/25 px-4 py-2.5 text-center text-xs font-semibold text-[#FFFFFF]"
                >
                  Sign Out ({profile.role.toUpperCase()})
                </button>
              ) : (
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={handleGoogleSignIn}
                  className="w-full rounded-xl bg-gradient-to-r from-[#D6B36A] to-[#E7C882] px-4 py-2.5 text-center text-xs font-bold text-[#050505]"
                >
                  {signingIn ? "Connecting to Google..." : "Continue with Google"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
