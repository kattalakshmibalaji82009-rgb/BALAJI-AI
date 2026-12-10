"use client";

import React from "react";
import Link from "next/link";

export function Footer() {
  return (
    <footer className="relative z-10 border-t border-[#D6B36A]/20 bg-[#050505]/95 px-4 py-10 text-[#E7E7E7]/75 sm:px-6">
      <div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 sm:flex-row sm:items-center">
        <div>
          <div className="text-base font-bold tracking-[0.22em] text-[#FFFFFF]">
            BALAJI AI
          </div>
          <p className="mt-1 text-xs tracking-[0.2em] text-[#D6B36A] uppercase">
            INTELLIGENCE WITHOUT LIMITS
          </p>
        </div>

        <div className="flex flex-wrap gap-5 text-xs">
          <Link href="/dashboard" className="hover:text-[#D6B36A]">
            Viewer Workspace
          </Link>
          <Link href="/admin" className="hover:text-[#D6B36A]">
            Administrator Console
          </Link>
          <Link href="/#plans" className="hover:text-[#D6B36A]">
            Subscriptions
          </Link>
        </div>
      </div>
    </footer>
  );
}
