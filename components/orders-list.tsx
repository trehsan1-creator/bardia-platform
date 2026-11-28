"use client";

import { useEffect, useState } from "react";
import { LoaderCircle, PackageSearch } from "lucide-react";
import { formatJalaliDate } from "@/lib/format";

const STATUS_LABELS: Record<string, string> = {
  received: "درخواست ثبت‌شده",
  files_uploaded: "فایل‌ها دریافت شدند",
  technical_review: "در حال بررسی فنی",
  awaiting_customer_approval: "در انتظار تأیید شما",
  ready_for_production: "آماده‌ی تولید",
  printing: "در حال چاپ",
  finishing: "در حال تکمیل",
  quality_control: "کنترل کیفیت",
  packaging: "آماده‌ی بسته‌بندی",
  shipped: "ارسال‌شده",
  delivered: "تحویل‌شده",
  rejected: "نیازمند پیگیری",
  cancelled: "لغوشده",
};

type CustomerOrder = { id: string; orderNumber: string; status: string; paymentStatus: string; totalPriceToman: number | null; createdAt: string; items: { product_name: string; quantity: number }[] };

export function OrdersList() {
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    async function load() {
      try {
        const ids = JSON.parse(window.localStorage.getItem("bardia-order-ids") || "[]") as string[];
        if (!ids.length) { if (alive) setLoading(false); return; }
        const response = await fetch("/api/orders/mine", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderIds: ids }) });
        const data = await response.json() as { orders?: CustomerOrder[] };
        if (!response.ok) throw new Error("Unable to load orders");
        if (alive) setOrders(data.orders ?? []);
      } catch {
        if (alive) setFailed(true);
      } finally {
        if (alive) setLoading(false);
      }
    }
    void load();
    return () => { alive = false; };
  }, []);

  if (loading) return <div className="empty-state"><div className="empty-state-icon"><LoaderCircle className="spin" /></div><p>در حال بررسی سفارش‌های این دستگاه ...</p></div>;
  if (!orders.length) return <div className="empty-state"><div className="empty-state-icon"><PackageSearch aria-hidden="true" /></div><h2>{failed ? "اتصال برقرار نشد" : "هنوز سفارشی ثبت نشده"}</h2><p>{failed ? "اتصال را بررسی کنید و دوباره صفحه را باز کنید." : "هر وقت سفارشی ثبت کنید، وضعیت آن روی همین دستگاه قابل مشاهده است."}</p></div>;

  return <div className="orders-stack">{orders.map((order) => <article className="order-status-card" key={order.id}>
    <div className="order-status-header"><strong dir="ltr">{order.orderNumber}</strong><span className="admin-status">{STATUS_LABELS[order.status] ?? "در حال بررسی"}</span></div>
    <p>{formatJalaliDate(order.createdAt)} · {order.items.map((item) => `${item.product_name} × ${item.quantity.toLocaleString("fa-IR")}`).join("، ")}</p>
    <p>قیمت: {order.totalPriceToman === null ? "در انتظار تأیید لابراتوار" : `${order.totalPriceToman.toLocaleString("fa-IR")} تومان`} · پرداخت: {order.paymentStatus === "paid" ? "تأییدشده" : "در انتظار تأیید"}</p>
  </article>)}</div>;
}
