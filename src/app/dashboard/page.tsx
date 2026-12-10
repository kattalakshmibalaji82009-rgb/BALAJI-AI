import { redirect } from "next/navigation";
import { createSupabaseServerClient, createSupabaseAdminClient } from "@/lib/supabase-server";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ViewerDashboard } from "@/components/ViewerDashboard";
import { SubscriptionPlanInfo, UserProfile } from "@/lib/types";

export default async function DashboardPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/");
  }

  const adminDb = createSupabaseAdminClient();
  const [{ data: profile }, { data: plans }] = await Promise.all([
    adminDb.from("profiles").select("*").eq("id", user.id).single(),
    adminDb.from("subscription_plans").select("*").order("price_inr", { ascending: true }),
  ]);

  if (!profile) {
    redirect("/");
  }

  return (
    <div className="min-h-screen bg-[#050505] text-[#E7E7E7]">
      <Navbar profile={profile as UserProfile} />
      <ViewerDashboard
        initialProfile={profile as UserProfile}
        plans={(plans || []) as SubscriptionPlanInfo[]}
      />
      <Footer />
    </div>
  );
}
