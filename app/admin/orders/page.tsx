import type { Metadata } from "next";
import { AdminShell } from "@/components/admin-shell";
import { AdminOrders } from "@/components/admin-orders";
import { requireAdmin } from "@/lib/admin-auth";

export const metadata: Metadata = { title: "مدیریت سفارش‌ها | BARDIA" };

export default async function AdminOrdersPage() {
  const admin = await requireAdmin();
  return <AdminShell admin={admin} title="سفارش‌ها" subtitle="بازبینی فایل‌ها، مشخصات و گردش کار هر سفارش."><AdminOrders /></AdminShell>;
}
