"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Check, Crown, Gem, Sparkles } from "lucide-react";
import { SubscriptionPlanCode, SubscriptionPlanInfo, UserProfile } from "@/lib/types";

declare global {
  interface Window {
    Razorpay?: any;
  }
}

interface SubscriptionCardsProps {
  plans: SubscriptionPlanInfo[];
  profile: UserProfile | null;
  onPlanUpdated?: () => void;
}

export function SubscriptionCards({
  plans,
  profile,
  onPlanUpdated,
}: SubscriptionCardsProps) {
  const [loadingPlan, setLoadingPlan] = useState<SubscriptionPlanCode | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    if (document.getElementById("razorpay-checkout-sdk")) return;
    const script = document.createElement("script");
    script.id = "razorpay-checkout-sdk";
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    document.body.appendChild(script);
  }, []);

  const orderedPlans: SubscriptionPlanInfo[] = ["FREE", "PREMIUM", "DIAMOND"].map(
    (code) =>
      plans.find((p) => p.plan_code === code) || {
        plan_code: code as SubscriptionPlanCode,
        title: code,
        price_inr: code === "DIAMOND" ? 1999 : code === "PREMIUM" ? 799 : 0,
        billing_cycle: "monthly",
        monthly_token_limit:
          code === "DIAMOND" ? 1500000 : code === "PREMIUM" ? 250000 : 25000,
        description:
          code === "DIAMOND"
            ? "Highest configured usage limits, priority routing, and studio tools."
            : code === "PREMIUM"
            ? "Expanded AI writing, coding, career prep, resume builder, and productivity tools."
            : "Starter access to AI chat, summarizer, and study workspace.",
        is_active: true,
      }
  );

  const handleSubscribe = async (planCode: SubscriptionPlanCode) => {
    if (planCode === "FREE") {
      setStatusMessage("FREE plan is active by default on new Viewer accounts.");
      return;
    }

    if (!profile) {
      setStatusMessage("Please sign in with Google first before upgrading your plan.");
      return;
    }

    if (!window.Razorpay) {
      setStatusMessage("Razorpay checkout script is still loading. Please try again.");
      return;
    }

    try {
      setLoadingPlan(planCode);
      setStatusMessage(null);

      const orderRes = await fetch("/api/razorpay/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planCode }),
      });
      const orderData = await orderRes.json();

      if (!orderRes.ok) {
        throw new Error(orderData.error || "Unable to create Razorpay order.");
      }

      const rzp = new window.Razorpay({
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency || "INR",
        name: "BALAJI AI",
        description: `${planCode} Subscription • INTELLIGENCE WITHOUT LIMITS`,
        order_id: orderData.orderId,
        prefill: {
          email: profile.email,
          name: profile.full_name || "BALAJI AI Member",
        },
        theme: {
          color: "#D6B36A",
        },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          const verifyRes = await fetch("/api/razorpay/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...response,
              planCode,
            }),
          });
          const verifyData = await verifyRes.json();
          if (!verifyRes.ok || !verifyData.verified) {
            setStatusMessage(verifyData.error || "Payment verification failed.");
            return;
          }
          setStatusMessage(
            `Payment verified! Your account is now upgraded to ${verifyData.plan}.`
          );
          onPlanUpdated?.();
        },
      });

      rzp.on("payment.failed", (resp: any) => {
        setStatusMessage(
          resp?.error?.description || "Payment was cancelled or failed."
        );
      });

      rzp.open();
    } catch (err: any) {
      setStatusMessage(err?.message || "Checkout error.");
    } finally {
      setLoadingPlan(null);
    }
  };

  return (
    <div id="plans" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <div className="mb-10 text-center">
        <p className="text-xs tracking-[0.3em] text-[#D6B36A] uppercase">
          Subscription Tiers
        </p>
        <h2 className="mt-2 text-2xl font-bold text-[#FFFFFF] sm:text-4xl">
          FREE • PREMIUM • DIAMOND
        </h2>
        <p className="mx-auto mt-2 max-w-2xl text-sm text-[#E7E7E7]/75">
          Prices and token limits are configurable by the Administrator and verified server-side via Razorpay.
        </p>
      </div>

      {statusMessage && (
        <div className="mx-auto mb-8 max-w-xl rounded-2xl border border-[#D6B36A]/40 bg-[#0B1020]/90 px-4 py-3 text-center text-xs text-[#E7E7E7]">
          {statusMessage}
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-3">
        {orderedPlans.map((plan, idx) => {
          const isDiamond = plan.plan_code === "DIAMOND";
          const isPremium = plan.plan_code === "PREMIUM";
          const isCurrent = profile?.plan === plan.plan_code;

          return (
            <motion.div
              key={plan.plan_code}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, delay: idx * 0.08 }}
              className={`relative flex flex-col justify-between rounded-3xl p-6 backdrop-blur-xl transition ${
                isDiamond
                  ? "border-2 border-[#D6B36A] bg-gradient-to-b from-[#161208]/95 via-[#0B1020]/90 to-[#050505] shadow-[0_0_50px_rgba(214,179,106,0.22)]"
                  : isPremium
                  ? "border border-[#E7E7E7]/40 bg-[#0B1020]/80"
                  : "border border-[#FFFFFF]/15 bg-[#050505]/80"
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold tracking-[0.25em] text-[#D6B36A] uppercase">
                    {plan.plan_code}
                  </span>
                  {isDiamond ? (
                    <Gem className="h-5 w-5 text-[#D6B36A]" />
                  ) : isPremium ? (
                    <Crown className="h-5 w-5 text-[#E7E7E7]" />
                  ) : (
                    <Sparkles className="h-5 w-5 text-[#E7E7E7]/60" />
                  )}
                </div>

                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-3xl font-bold text-[#FFFFFF]">
                    ₹{plan.price_inr}
                  </span>
                  <span className="text-xs text-[#E7E7E7]/65">
                    / {plan.billing_cycle}
                  </span>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-[#E7E7E7]/75">
                  {plan.description}
                </p>

                <ul className="mt-6 space-y-2.5 text-xs text-[#E7E7E7]/85">
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-[#D6B36A]" />
                    <span>
                      {plan.monthly_token_limit.toLocaleString()} monthly tokens
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-[#D6B36A]" />
                    <span>Multi-provider failover routing (NVIDIA NIM & OpenRouter)</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-[#D6B36A]" />
                    <span>Personal workspace & saved projects</span>
                  </li>
                </ul>
              </div>

              <button
                type="button"
                disabled={loadingPlan === plan.plan_code || isCurrent}
                onClick={() => handleSubscribe(plan.plan_code)}
                className={`mt-8 w-full rounded-xl px-4 py-3 text-xs font-bold tracking-wider uppercase transition disabled:opacity-60 ${
                  isDiamond
                    ? "bg-gradient-to-r from-[#D6B36A] via-[#F2D99B] to-[#D6B36A] text-[#050505] hover:brightness-110"
                    : isPremium
                    ? "border border-[#D6B36A] bg-[#D6B36A]/15 text-[#FFFFFF] hover:bg-[#D6B36A] hover:text-[#050505]"
                    : "border border-[#E7E7E7]/25 bg-transparent text-[#E7E7E7] hover:border-[#D6B36A]"
                }`}
              >
                {isCurrent
                  ? "Current Plan"
                  : loadingPlan === plan.plan_code
                  ? "Opening Razorpay..."
                  : plan.plan_code === "FREE"
                  ? "Starter Plan"
                  : `Upgrade to ${plan.plan_code}`}
              </button>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
