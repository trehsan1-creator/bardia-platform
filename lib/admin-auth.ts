import { redirect } from "next/navigation";
import { createSupabaseServer } from "@/lib/supabase/server";

export type AdminIdentity = {
  id: string;
  auth_user_id: string;
  username: string;
  full_name: string;
  role: string;
};

export async function getAdminIdentity(): Promise<AdminIdentity | null> {
  const client = await createSupabaseServer();
  if (!client) return null;
  const { data, error } = await client.auth.getUser();
  if (error || !data.user) return null;

  const { data: admin, error: adminError } = await client
    .from("admin_users")
    .select("id, auth_user_id, username, full_name, role")
    .eq("auth_user_id", data.user.id)
    .eq("is_active", true)
    .maybeSingle();
  if (adminError || !admin) return null;
  return admin as AdminIdentity;
}

export async function requireAdmin() {
  const admin = await getAdminIdentity();
  if (!admin) redirect("/admin/login");
  return admin;
}
