"use client";

import { useEffect, useState } from "react";
import { ExternalLink, FileImage, LoaderCircle, RefreshCw, Save } from "lucide-react";
import { formatJalaliDate } from "@/lib/format";
import { toLatinDigits } from "@/lib/validation";

type OrderFile = { id: string; original_filename: string; file_size_bytes: number; upload_status: string; processing_status: string };
type OrderItem = { product_name: string; quantity: number; configuration: Record<string, unknown> };
type AdminOrder = {
  id: string; order_number: string; status: string; payment_status: string; total_price_toman: number | null; price_confirmed: boolean; delivery_city: string; delivery_address: string; created_at: string; internal_note: string | null;
  customers: { full_name: string; phone: string } | { full_name: string; phone: string }[] | null;
  order_items: OrderItem[]; order_files: OrderFile[];
};

const orderStatusLabels: Record<string, string> = {
  received: "ثبت‌شده", files_uploaded: "فایل دریافت شد", technical_review: "بررسی فنی", awaiting_customer_approval: "تأیید مشتری",
  ready_for_production: "آماده‌ی تولید", printing: "چاپ", finishing: "تکمیل / صحافی", quality_control: "کنترل کیفیت",
  packaging: "بسته‌بندی", shipped: "ارسال‌شده", delivered: "تحویل‌شده", rejected: "نیازمند پیگیری", cancelled: "لغوشده",
};
const orderStatuses = Object.entries(orderStatusLabels);
const paymentStatusLabels: Record<string, string> = { pending: "در انتظار", awaiting_confirmation: "در انتظار تأیید", paid: "تأیید پرداخت", failed: "ناموفق", refunded: "مستردشده", manual_review: "بررسی دستی" };

function customerOf(order: AdminOrder) {
  return Array.isArray(order.customers) ? order.customers[0] : order.customers;
}

export function AdminOrders() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState<string | null>(null);
  const [changes, setChanges] = useState<Record<string, { status: string; paymentStatus: string; note: string }>>({});
  const [quoteDrafts, setQuoteDrafts] = useState<Record<string, string>>({});

  async function load(showSpinner = false) {
    if (showSpinner) setLoading(true);
    try {
      const response = await fetch("/api/admin/orders", { cache: "no-store" });
      const data = await response.json() as { orders?: AdminOrder[]; error?: string };
      if (!response.ok) throw new Error(data.error || "سفارش‌ها بارگذاری نشدند.");
      setOrders(data.orders ?? []);
      setChanges(Object.fromEntries((data.orders ?? []).map((order) => [order.id, { status: order.status, paymentStatus: order.payment_status, note: "" }])));
      setQuoteDrafts(Object.fromEntries((data.orders ?? []).map((order) => [order.id, order.total_price_toman === null ? "" : String(order.total_price_toman)])));
      setError("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "ارتباط برقرار نشد.");
    } finally { setLoading(false); }
  }

  useEffect(() => { const timer = window.setTimeout(() => { void load(); }, 0); return () => window.clearTimeout(timer); }, []);

  function change(id: string, field: "status" | "paymentStatus" | "note", value: string) {
    setChanges((current) => ({ ...current, [id]: { ...current[id], [field]: value } }));
  }

  async function saveQuote(id: string) {
    const digits = toLatinDigits(quoteDrafts[id] ?? "").replace(/[٬,،\s]/g, "");
    if (!/^\d{1,13}$/.test(digits) || Number(digits) > 9_000_000_000_000) {
      setError("مبلغ نهایی را به تومان و فقط با رقم وارد کنید.");
      return;
    }
    setSaving(id); setError("");
    try {
      const response = await fetch("/api/admin/orders", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId: id, confirmPrice: true, totalPriceToman: Number(digits) }) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "تأیید مبلغ انجام نشد.");
      await load();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "تأیید مبلغ انجام نشد."); }
    finally { setSaving(null); }
  }

  async function save(id: string) {
    setSaving(id); setError("");
    try {
      const response = await fetch("/api/admin/orders", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId: id, ...changes[id] }) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "ذخیره انجام نشد.");
      await load();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "ذخیره‌ی سفارش انجام نشد."); }
    finally { setSaving(null); }
  }

  async function preview(fileId: string) {
    const tab = window.open("about:blank", "_blank", "noopener,noreferrer");
    try {
      const response = await fetch(`/api/admin/files/${fileId}`, { cache: "no-store" });
      const data = await response.json() as { url?: string; error?: string };
      if (!response.ok || !data.url) throw new Error(data.error || "پیش‌نمایش در دسترس نیست.");
      if (tab) tab.location.href = data.url;
      else setError("مرورگر بازکردن پنجره‌ی پیش‌نمایش را مسدود کرد؛ دوباره کلیک کنید.");
    } catch {
      tab?.close(); setError("پیوند خصوصی فایل ساخته نشد. دوباره تلاش کنید.");
    }
  }

  if (loading) return <div className="admin-empty"><LoaderCircle className="spin" size={17} /> در حال دریافت سفارش‌ها ...</div>;
  return <div>
    <div className="admin-toolbar"><span>تا ۱۰۰ سفارش اخیر · فایل‌های اصلی خصوصی‌اند</span><button className="admin-refresh" type="button" onClick={() => load(true)}><RefreshCw size={14} /> تازه‌سازی</button></div>
    {error ? <p className="form-error" role="alert">{error}</p> : null}
    {orders.length ? <div className="admin-order-list">{orders.map((order) => {
      const customer = customerOf(order);
      const draft = changes[order.id] ?? { status: order.status, paymentStatus: order.payment_status, note: "" };
      return <article className="admin-order-card" key={order.id}>
        <div className="admin-order-card-head"><div><strong dir="ltr">{order.order_number}</strong><span>{formatJalaliDate(order.created_at)} · {customer?.full_name ?? "مشتری"}</span></div><a href={`tel:${customer?.phone ?? ""}`} className="text-link">{customer?.phone ?? "بدون شماره"}</a></div>
        <div className="admin-order-meta"><span className="admin-status">{orderStatusLabels[order.status] ?? order.status}</span><span>{order.payment_status === "paid" ? "پرداخت تأییدشده" : "پرداخت در انتظار"}</span><span>{order.price_confirmed && order.total_price_toman !== null ? `${order.total_price_toman.toLocaleString("fa-IR")} تومان` : "قیمت تأیید نشده"}</span></div>
        <details className="admin-order-details">
          <summary>جزئیات سفارش · {order.order_items?.length ?? 0} مورد · {order.order_files?.length ?? 0} فایل</summary>
          <div className="admin-details-body">
            <p><strong>تحویل:</strong> {order.delivery_city}، {order.delivery_address}</p>
            {order.order_items?.map((item, index) => <div className="admin-order-item" key={`${item.product_name}-${index}`}><strong>{item.product_name} × {item.quantity.toLocaleString("fa-IR")}</strong><div className="admin-config-lines">{Object.entries(item.configuration ?? {}).filter(([, value]) => typeof value === "string" && value.trim()).map(([key, value]) => <span key={key}>{({ dimensions: "ابعاد", material: "متریال", pages: "صفحه", finishing: "پرداخت", note: "یادداشت" } as Record<string,string>)[key] ?? key}: {String(value)}</span>)}</div></div>)}
            <div className="admin-files-list"><strong>فایل‌های سفارش</strong>{order.order_files?.length ? order.order_files.map((file) => <div className="admin-file-row" key={file.id}><FileImage size={15} aria-hidden="true" /><span>{file.original_filename} · {(file.file_size_bytes / 1024 / 1024).toFixed(1)} MB · {file.upload_status === "uploaded" ? "دریافت‌شده" : "در انتظار"}</span>{file.upload_status === "uploaded" ? <button type="button" onClick={() => preview(file.id)} aria-label="پیش‌نمایش امن"><ExternalLink size={14} /></button> : null}</div>) : <p>فایلی برای این سفارش ثبت نشده است.</p>}</div>
          </div>
        </details>
        <div className="admin-quote-row">
          <label className="field"><span>قیمت نهاییِ تأییدشده (تومان)</span><input dir="ltr" inputMode="numeric" maxLength={16} value={quoteDrafts[order.id] ?? ""} onChange={(event) => setQuoteDrafts((current) => ({ ...current, [order.id]: event.target.value }))} placeholder="پس از بررسی لابراتوار" disabled={order.payment_status === "paid"} /></label>
          <button className="button button--small" type="button" onClick={() => saveQuote(order.id)} disabled={saving === order.id || order.payment_status === "paid"}>{saving === order.id ? <LoaderCircle className="spin" size={14} /> : <Save size={14} />} تأیید قیمت</button>
        </div>
        <div className="admin-edit-grid">
          <label className="field"><span>مرحله‌ی سفارش</span><select value={draft.status} onChange={(event) => change(order.id, "status", event.target.value)}>{orderStatuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <label className="field"><span>وضعیت پرداخت</span><select value={draft.paymentStatus} onChange={(event) => change(order.id, "paymentStatus", event.target.value)}>{Object.entries(paymentStatusLabels).map(([value, label]) => <option key={value} value={value} disabled={value === "paid" && !order.price_confirmed}>{label}{value === "paid" && !order.price_confirmed ? " · مبلغ تأیید نشده" : ""}</option>)}</select></label>
        </div>
        <label className="field admin-note-field"><span>یادداشت داخلی / دلیل تغییر</span><input maxLength={500} value={draft.note} onChange={(event) => change(order.id, "note", event.target.value)} placeholder="فقط برای تیم بردیا" /></label>
        <div className="admin-order-save"><span>هر تغییر مرحله در تاریخچه‌ی تولید ثبت می‌شود.</span><button className="button button--small" type="button" onClick={() => save(order.id)} disabled={saving === order.id}>{saving === order.id ? <LoaderCircle className="spin" size={14} /> : <Save size={14} />} ثبت تغییر</button></div>
      </article>;
    })}</div> : <div className="admin-empty">هنوز سفارشی ثبت نشده است.</div>}
  </div>;
}
