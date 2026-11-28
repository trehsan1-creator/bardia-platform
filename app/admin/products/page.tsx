import type { Metadata } from "next";
import { AdminShell } from "@/components/admin-shell";
import { AdminProductManager } from "@/components/admin-product-manager";
import { requireAdmin } from "@/lib/admin-auth";

export const metadata: Metadata = { title: "مدیریت محصولات | BARDIA" };

export default async function AdminProductsPage() {
  const admin = await requireAdmin();
  return <AdminShell admin={admin} title="محصولات" subtitle="محصولات اولیه به‌صورت پیش‌نویس ثبت شده‌اند؛ تا تکمیل مشخصات و قیمت منتشر نمی‌شوند."><AdminProductManager /></AdminShell>;
}
