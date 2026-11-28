import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminShell } from "@/components/admin-shell";
import { AdminProductManager } from "@/components/admin-product-manager";
import { AdminFiles } from "@/components/admin-files";
import { AdminPartnerships } from "@/components/admin-partnerships";
import { AdminContentManager } from "@/components/admin-content-manager";
import { AdminSettings } from "@/components/admin-settings";
import { AdminOrders } from "@/components/admin-orders";
import { requireAdmin } from "@/lib/admin-auth";
import { createSupabaseServer } from "@/lib/supabase/server";
import { formatJalaliDate } from "@/lib/format";

export const metadata: Metadata = { title: "مدیریت | BARDIA" };
const pages: Record<string, { title: string; subtitle: string }> = {
  pricing: { title: "قیمت‌گذاری", subtitle: "قیمت فقط پس از تأیید لابراتوار و مشخص‌شدن مشخصات تولید ثبت می‌شود." },
  customers: { title: "مشتریان", subtitle: "سوابق تماسِ سفارش‌ها؛ اطلاعات فقط برای مدیران قابل مشاهده است." },
  files: { title: "تصاویر و فایل‌ها", subtitle: "فایل‌های اصلی خصوصی‌اند؛ پیوند پیش‌نمایش کوتاه‌عمر و مدیرمحور است." },
  production: { title: "گردش تولید", subtitle: "رویدادهای تغییر وضعیت سفارش به ترتیب زمان." },
  payments: { title: "پرداخت‌ها", subtitle: "تأیید پرداخت فقط پس از ثبت مبلغ نهایی و تطبیق دستی انجام می‌شود." },
  content: { title: "مدیریت محتوا", subtitle: "متن منتشرشده‌ی صفحه‌ی اصلی را ویرایش کنید." },
  partnerships: { title: "درخواست‌های همکاری", subtitle: "پیگیری درخواست‌های عکاسان و آتلیه‌ها." },
  settings: { title: "تنظیمات", subtitle: "امنیت حساب مدیر و اطلاعات تماس لابراتوار." },
};

export default async function AdminSectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  const page = pages[section];
  if (!page) notFound();
  const admin = await requireAdmin();
  if (section === "pricing") return <AdminShell admin={admin} {...page}><AdminProductManager /></AdminShell>;
  if (section === "files") return <AdminShell admin={admin} {...page}><AdminFiles /></AdminShell>;
  if (section === "partnerships") return <AdminShell admin={admin} {...page}><AdminPartnerships /></AdminShell>;
  if (section === "content") return <AdminShell admin={admin} {...page}><AdminContentManager /></AdminShell>;
  if (section === "settings") return <AdminShell admin={admin} {...page}><AdminSettings /></AdminShell>;
  if (section === "payments") return <AdminShell admin={admin} {...page}><div className="admin-notice">برای جلوگیری از ثبت نادرست، فقط پس از واردکردن و تأیید مبلغ نهایی، وضعیت پرداخت را در سفارش تغییر دهید.</div><AdminOrders /></AdminShell>;

  const client = await createSupabaseServer();
  if (section === "customers") {
    const { data } = client ? await client.from("customers").select("id,full_name,phone,created_at").order("created_at", { ascending: false }).limit(100) : { data: [] };
    return <AdminShell admin={admin} {...page}>{data?.length ? <div className="admin-record-list">{data.map((customer) => <article className="admin-record-row" key={customer.id}><div><strong>{customer.full_name}</strong><span dir="ltr">{customer.phone}</span></div><small>{formatJalaliDate(customer.created_at)}</small></article>)}</div> : <div className="admin-empty">هنوز مشتری‌ای ثبت نشده است.</div>}</AdminShell>;
  }
  const { data: events } = client ? await client.from("production_events").select("id,order_id,status,note,occurred_at,orders(order_number)").order("occurred_at", { ascending: false }).limit(100) : { data: [] };
  return <AdminShell admin={admin} {...page}>{events?.length ? <div className="admin-record-list">{events.map((event) => { const order = Array.isArray(event.orders) ? event.orders[0] : event.orders; return <article className="admin-record-row" key={event.id}><div><strong dir="ltr">{order?.order_number ?? event.order_id}</strong><span>{event.status} · {event.note || "بدون یادداشت"}</span></div><small>{formatJalaliDate(event.occurred_at)}</small></article>; })}</div> : <div className="admin-empty">پس از ثبت سفارش و تغییر مرحله، تاریخچه‌ی تولید اینجا نمایش داده می‌شود.</div>}</AdminShell>;
}
