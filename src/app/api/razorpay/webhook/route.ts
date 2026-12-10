import crypto from "crypto";
import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase-server";

export async function POST(request: Request) {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!webhookSecret) {
      return NextResponse.json({ error: "Webhook secret not configured." }, { status: 500 });
    }

    const rawBody = await request.text();
    const signature = request.headers.get("x-razorpay-signature") || "";

    const expectedSignature = crypto
      .createHmac("sha256", webhookSecret)
      .update(rawBody)
      .digest("hex");

    if (
      signature.length !== expectedSignature.length ||
      !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature))
    ) {
      return NextResponse.json({ error: "Invalid webhook signature." }, { status: 400 });
    }

    const event = JSON.parse(rawBody);
    const adminDb = createSupabaseAdminClient();

    if (event?.event === "payment.captured") {
      const paymentEntity = event?.payload?.payment?.entity;
      const orderId = paymentEntity?.order_id;
      const paymentId = paymentEntity?.id;
      const notes = paymentEntity?.notes || {};

      if (orderId) {
        await adminDb
          .from("payment_transactions")
          .update({
            razorpay_payment_id: paymentId,
            status: "verified",
          })
          .eq("razorpay_order_id", orderId);
      }

      if (notes.userId && (notes.planCode === "PREMIUM" || notes.planCode === "DIAMOND")) {
        const { data: planRow } = await adminDb
          .from("subscription_plans")
          .select("monthly_token_limit")
          .eq("plan_code", notes.planCode)
          .maybeSingle();

        await adminDb
          .from("profiles")
          .update({
            plan: notes.planCode,
            monthly_token_limit: Number(
              planRow?.monthly_token_limit ||
                (notes.planCode === "DIAMOND" ? 1500000 : 250000)
            ),
            subscription_status: "active",
            updated_at: new Date().toISOString(),
          })
          .eq("id", notes.userId);
      }
    }

    return NextResponse.json({ received: true });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Webhook error." },
      { status: 500 }
    );
  }
}
