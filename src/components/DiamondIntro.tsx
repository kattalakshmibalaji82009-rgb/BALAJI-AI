"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { DiamondScene } from "./DiamondScene";

interface DiamondIntroProps {
  open: boolean;
  onComplete: () => void;
}

export function DiamondIntro({ open, onComplete }: DiamondIntroProps) {
  const [stage, setStage] = useState(1);

  useEffect(() => {
    if (!open) return;
    setStage(1);

    const t1 = window.setTimeout(() => setStage(2), 900);
    const t2 = window.setTimeout(() => setStage(3), 1900);
    const t3 = window.setTimeout(() => setStage(4), 3000);
    const t4 = window.setTimeout(() => setStage(5), 4000);
    const t5 = window.setTimeout(() => onComplete(), 5400);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
      window.clearTimeout(t5);
    };
  }, [open, onComplete]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.04 }}
          transition={{ duration: 0.65, ease: "easeInOut" }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#050505] px-4 text-center"
        >
          <div className="absolute top-5 right-5 z-20">
            <button
              type="button"
              onClick={onComplete}
              className="rounded-full border border-[#D6B36A]/50 bg-[#0B1020]/90 px-4 py-1.5 text-xs font-medium tracking-widest text-[#D6B36A] uppercase transition hover:bg-[#D6B36A] hover:text-[#050505]"
            >
              Skip Intro
            </button>
          </div>

          <div className="w-full max-w-md">
            <DiamondScene
              burstTrigger={stage >= 4 ? stage : 0}
              heightClass="h-[290px] sm:h-[340px]"
            />
          </div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{
              opacity: stage >= 2 ? 1 : 0.25,
              y: stage >= 2 ? 0 : 12,
            }}
            transition={{ duration: 0.7 }}
            className="mt-6"
          >
            <p className="text-xs tracking-[0.35em] text-[#D6B36A] uppercase">
              Stage {stage} of 6 • Cinematic Reveal
            </p>
            <h1 className="mt-2 bg-gradient-to-r from-[#D6B36A] via-[#FFFFFF] to-[#D6B36A] bg-clip-text text-3xl font-bold tracking-[0.18em] text-transparent sm:text-5xl">
              BALAJI AI
            </h1>
            <p className="mt-2 text-xs font-medium tracking-[0.28em] text-[#E7E7E7]/90 uppercase sm:text-sm">
              INTELLIGENCE WITHOUT LIMITS
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
