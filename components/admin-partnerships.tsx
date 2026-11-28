"use client";

import { useEffect, useState } from "react";
import { LoaderCircle, RefreshCw, Save } from "lucide-react";
import { formatJalaliDate } from "@/lib/format";

type Inquiry = { id: string; name: string; phone: string; message: string; status: "new" | "contacted" | "accepted" | "declined"; created_at: string };
const labels = { new: "جدید", contacted: "تماس گرفته شد", accepted: "پذیرفته‌شده", declined: "ردشده" };

export function AdminPartnerships() {
  const [items, setItems] = useState<Inquiry[]>([]);
  const [drafts, setDrafts] = useState<Record<string, Inquiry["status"]>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState("");
  async function load(showSpinner = false) {
    if (showSpinner) setLoading(true);
    try {
      const response = await fetch("/api/admin/partnerships", { cache: "no-store" });
      const data = await response.json() as { inquiries?: Inquiry[]; error?: string };
      if (!response.ok) throw new Error(data.error || "درخواست‌ها بارگذاری نشدند.");
      setItems(data.inquiries ?? []); setDrafts(Object.fromEntries((data.inquiries ?? []).map((item) => [item.id, item.status]))); setError("");
    } catch (caught) { setError(caught instanceof Error ? caught.message : "ارتباط برقرار نشد."); }
    finally { setLoading(false); }
  }
  useEffect(() => { const timer = window.setTimeout(() => { void load(); }, 0); return () => window.clearTimeout(timer); }, []);
  async function save(id: string) {
    setSaving(id); setError("");
    try {
      const response = await fetch("/api/admin/partnerships", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, status: drafts[id] }) });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || "ذخیره انجام نشد.");
      await load();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "ذخیره انجام نشد."); }
    finally { setSaving(null); }
  }
  if (loading) return <div className="admin-empty"><LoaderCircle className="spin" size={17} /> در حال بارگذاری ...</div>;
  return <div>
    <div className="admin-toolbar"><span>درخواست‌های ارتباطی عکاسان و آتلیه‌ها</span><button className="admin-refresh" type="button" onClick={() => load(true)}><RefreshCw size={14} /> تازه‌سازی</button></div>
    {error ? <p className="form-error">{error}</p> : null}
    {items.length ? <div className="admin-inquiries">{items.map((item) => <article className="admin-inquiry" key={item.id}>
      <div><strong>{item.name}</strong><span><a href={`tel:${item.phone}`} dir="ltr">{item.phone}</a> · {formatJalaliDate(item.created_at)}</span><p>{item.message || "بدون توضیح"}</p></div>
      <div className="admin-inquiry-actions"><select value={drafts[item.id] ?? item.status} onChange={(event) => setDrafts((current) => ({ ...current, [item.id]: event.target.value as Inquiry["status"] }))}>{Object.entries(labels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select><button className="button button--small" type="button" disabled={saving === item.id} onClick={() => save(item.id)}>{saving === item.id ? <LoaderCircle className="spin" size={14} /> : <Save size={14} />} ذخیره</button></div>
    </article>)}</div> : <div className="admin-empty">درخواستی برای همکاری ثبت نشده است.</div>}
  </div>;
}
