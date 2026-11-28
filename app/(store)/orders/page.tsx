import type { Metadata } from "next";
import { OrdersList } from "@/components/orders-list";

export const metadata: Metadata = { title: "سفارش‌های من" };

export default function OrdersPage() {
  return <div className="page-wrap"><header className="page-heading"><span className="section-kicker">در جریان سفارش‌ها</span><h1>سفارش‌های من</h1><p>وضعیت سفارش‌های همین مرورگر، به‌صورت خصوصی بررسی می‌شود. برای امنیت، پیوند دسترسی فقط روی این دستگاه نگه داشته می‌شود.</p></header><OrdersList /></div>;
}
