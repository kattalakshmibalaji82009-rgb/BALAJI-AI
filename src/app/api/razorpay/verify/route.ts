import crypto from "crypto";
import { NextResponse } from "next/server";
import { createSupabaseServerClient, createSupabaseAdminClient } from "@/lib/supabase-server";
import { SubscriptionPlanCode } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const secret = process.env.RAZORPAY_KEY_SECRET;
    if (!secret) {
      return NextResponse.json({ error: "Missing Razorpay server secret." }, { status: 500 });
    }

    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      planCode,
    } = await request.json();

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return NextResponse.json({ error: "Missing payment verification fields." }, { status: 400 });
    }

    const expectedSignature = crypto
      .createHmac("sha256", secret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    const isValid = crypto.timingSafeEqual(
      Buffer.from(expectedSignature),
      Buffer.from(String(razorpay_signature))
    );

    if (!isValid) {
      return NextResponse.json({ error: "Invalid payment signature." }, { status: 400 });
    }

    const targetPlan: SubscriptionPlanCode =
      planCode === "DIAMOND" ? "DIAMOND" : "PREMIUM";

    const adminDb = createSupabaseAdminClient();
    const { data: planRow } = await adminDb
      .from("subscription_plans")
      .select("monthly_token_limit")
      .eq("plan_code", targetPlan)
      .maybeSingle();

    const newTokenLimit = Number(
      planRow?.monthly_token_limit || (targetPlan === "DIAMOND" ? 1500000 : 250000)
    );

    await adminDb
      .from("payment_transactions")
      .update({
        razorpay_payment_id,
        status: "verified",
      })
      .eq("razorpay_order_id", razorpay_order_id)
      .eq("user_id", user.id);

    await adminDb
      .from("profiles")
      .update({
        plan: targetPlan,
        monthly_token_limit: newTokenLimit,
        subscription_status: "active",
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id);

    return NextResponse.json({
      verified: true,
      plan: targetPlan,
      monthlyTokenLimit: newTokenLimit,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Payment verification failed." },
      { status: 500 }
    );
  }
}
