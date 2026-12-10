import { redirect } from "next/navigation";
import { createSupabaseServerClient, createSupabaseAdminClient } from "@/lib/supabase-server";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { AdminDashboard } from "@/components/AdminDashboard";
import { UserProfile } from "@/lib/types";

export default async function AdminPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/");
  }

  const adminDb = createSupabaseAdminClient();
  const { data: profile } = await adminDb
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (!profile || profile.role !== "administrator") {
    redirect("/dashboard");
  }

  return (
    <div className="min-h-screen bg-[#050505] text-[#E7E7E7]">
      <Navbar profile={profile as UserProfile} />
      <AdminDashboard />
      <Footer />
    </div>
  );
}
