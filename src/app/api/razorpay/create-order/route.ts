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
      return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
    }

    const { planCode } = await request.json();
    const targetPlan: SubscriptionPlanCode =
      planCode === "DIAMOND" ? "DIAMOND" : "PREMIUM";

    const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
      return NextResponse.json(
        { error: "Razorpay keys are not configured on the server yet." },
        { status: 500 }
      );
    }

    const adminDb = createSupabaseAdminClient();
    const { data: planRow } = await adminDb
      .from("subscription_plans")
      .select("*")
      .eq("plan_code", targetPlan)
      .single();

    const amountInr = Number(planRow?.price_inr || (targetPlan === "DIAMOND" ? 1999 : 799));
    const amountPaise = Math.max(100, amountInr * 100);

    const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    const rzResponse = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${authHeader}`,
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: "INR",
        receipt: `balaji_${targetPlan.toLowerCase()}_${Date.now()}`,
        notes: {
          userId: user.id,
          planCode: targetPlan,
        },
      }),
    });

    if (!rzResponse.ok) {
      const errText = await rzResponse.text();
      return NextResponse.json(
        { error: `Razorpay order creation failed: ${errText}` },
        { status: 400 }
      );
    }

    const order = await rzResponse.json();

    await adminDb.from("payment_transactions").insert({
      user_id: user.id,
      plan_code: targetPlan,
      razorpay_order_id: order.id,
      amount_inr: amountInr,
      status: "created",
    });

    return NextResponse.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId,
      planCode: targetPlan,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Unable to create order." },
      { status: 500 }
    );
  }
}
