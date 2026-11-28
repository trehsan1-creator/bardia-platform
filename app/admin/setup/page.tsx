import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BrandMark } from "@/components/brand-mark";
import { AdminSetupForm } from "@/components/admin-setup-form";
import { getAdminIdentity } from "@/lib/admin-auth";

export const metadata: Metadata = { title: "راه‌اندازی مدیر | BARDIA" };

export default async function AdminSetupPage() {
  if (await getAdminIdentity()) redirect("/admin");
  return <main className="admin-auth-wrap"><section className="admin-auth-card"><BrandMark /><h1>راه‌اندازی مدیر اولیه</h1><p>این فرایند فقط یک‌بار قابل انجام است. حساب مدیر با Supabase Auth ساخته و دسترسی راه‌اندازی در پایگاه‌داده به‌صورت اتمیک مصرف می‌شود.</p><AdminSetupForm /></section></main>;
}
