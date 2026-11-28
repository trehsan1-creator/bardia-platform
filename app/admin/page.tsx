import type { Metadata } from "next";
import { createSupabaseServer } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/admin-auth";
import { AdminShell } from "@/components/admin-shell";
import { formatToman } from "@/lib/format";

export const metadata: Metadata = { title: "داشبورد مدیریت | BARDIA" };

const metrics = [
  { key: "received", label: "درخواست‌های تازه" },
  { key: "active", label: "سفارش‌های فعال" },
  { key: "review", label: "در انتظار بررسی" },
  { key: "production", label: "در حال تولید" },
  { key: "packaging", label: "آماده‌ی ارسال" },
  { key: "delivered", label: "تحویل‌شده" },
  { key: "revenue", label: "دریافتی تأییدشده" },
  { key: "quote", label: "منتظر اعلام قیمت" },
] as const;

export default async function AdminDashboard() {
  const identity = await requireAdmin();
  const client = await createSupabaseServer();
  const emptyCounts: Record<string, number | null> = Object.fromEntries(metrics.map((metric) => [metric.key, null]));
  let counts = emptyCounts;
  let average = "—";
  let delayed = 0;
  let recent: Array<{ id: string; order_number: string; status: string; created_at: string; payment_status: string }> = [];
  let connected = Boolean(client);

  if (client) {
    const [received, active, review, production, packaging, delivered, quote, paidRows, recentRows, oldReview] = await Promise.all([
      client.from("orders").select("id", { count: "exact", head: true }).eq("status", "received"),
      client.from("orders").select("id", { count: "exact", head: true }).not("status", "in", "(delivered,cancelled,rejected)"),
      client.from("orders").select("id", { count: "exact", head: true }).in("status", ["technical_review", "awaiting_customer_approval"]),
      client.from("orders").select("id", { count: "exact", head: true }).in("status", ["printing", "finishing", "quality_control"]),
      client.from("orders").select("id", { count: "exact", head: true }).eq("status", "packaging"),
      client.from("orders").select("id", { count: "exact", head: true }).eq("status", "delivered"),
      client.from("orders").select("id", { count: "exact", head: true }).is("total_price_toman", null),
      client.from("payments").select("amount_toman").eq("status", "succeeded").limit(1000),
      client.from("orders").select("id,order_number,status,created_at,payment_status").order("created_at", { ascending: false }).limit(6),
      // eslint-disable-next-line react-hooks/purity -- evaluated per server request so the 72-hour aging window stays current.
      client.from("orders").select("id", { count: "exact", head: true }).eq("status", "awaiting_customer_approval").lt("created_at", new Date(Date.now() - 72 * 60 * 60 * 1000).toISOString()),
    ]);
    connected = ![received.error, active.error, review.error, production.error, packaging.error, delivered.error, quote.error, recentRows.error].some(Boolean);
    const paid = (paidRows.data ?? []).reduce((sum, row) => sum + Number(row.amount_toman ?? 0), 0);
    const paidCount = paidRows.data?.length ?? 0;
    counts = {
      received: received.count ?? 0,
      active: active.count ?? 0,
      review: review.count ?? 0,
      production: production.count ?? 0,
      packaging: packaging.count ?? 0,
      delivered: delivered.count ?? 0,
      revenue: paid,
      quote: quote.count ?? 0,
    };
    average = paidCount ? formatToman(Math.round(paid / paidCount)) : "—";
    delayed = oldReview.count ?? 0;
    recent = (recentRows.data ?? []) as typeof recent;
  } else connected = false;

  return <AdminShell admin={identity} title="داشبورد" subtitle="نمای کوتاه از سفارش‌ها و وضعیت روز لابراتوار.">
    {!connected ? <div className="admin-notice">اتصال داده در دسترس نیست؛ شاخص‌ها نمایش داده نمی‌شوند. تنظیمات Supabase را بررسی کنید.</div> : null}
    <div className="admin-kpis">{metrics.map(({ key, label }) => {
      const value = counts[key];
      const display = value === null ? "—" : key === "revenue" ? formatToman(value) : value.toLocaleString("fa-IR");
      return <article className="admin-kpi" key={key}><span>{label}</span><strong>{display}</strong><small>{key === "revenue" ? "فقط پرداخت‌های تأییدشده" : "بر اساس وضعیت پایگاه‌داده"}</small></article>;
    })}</div>
    <section className="admin-card"><h2>میانگین دریافتی هر سفارشِ پرداخت‌شده</h2><p className="admin-avg">{average}</p><p className="admin-muted">این عدد فقط از پرداخت‌هایی محاسبه می‌شود که مدیر آن‌ها را تأیید کرده است.</p></section>
    <section className="admin-card"><div className="admin-card-heading"><h2>آخرین درخواست‌ها</h2><span>در انتظار بررسی بیش از ۷۲ ساعت: {delayed.toLocaleString("fa-IR")}</span></div>
      {recent.length ? recent.map((order) => <div className="admin-order-row" key={order.id}><div><strong dir="ltr">{order.order_number}</strong><span>{new Date(order.created_at).toLocaleDateString("fa-IR-u-ca-persian", { timeZone: "Asia/Tehran" })}</span></div><span className="admin-status">{order.status}</span><span>{order.payment_status === "paid" ? "پرداخت‌شده" : "در انتظار پرداخت"}</span></div>) : <div className="admin-empty">هنوز سفارشی ثبت نشده است.</div>}
    </section>
  </AdminShell>;
}
