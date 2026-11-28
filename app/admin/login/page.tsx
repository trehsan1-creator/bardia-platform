import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BrandMark } from "@/components/brand-mark";
import { AdminLoginForm } from "@/components/admin-login-form";
import { getAdminIdentity } from "@/lib/admin-auth";

export const metadata: Metadata = { title: "ورود مدیریت | BARDIA" };

export default async function AdminLoginPage() {
  if (await getAdminIdentity()) redirect("/admin");
  return <main className="admin-auth-wrap"><section className="admin-auth-card"><BrandMark /><h1>ورود به پنل بردیا</h1><p>حساب مدیر با نام کاربری و گذرواژه‌ی ثبت‌شده در راه‌اندازی اولیه وارد می‌شود.</p><AdminLoginForm /></section></main>;
}
