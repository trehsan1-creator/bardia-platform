"use client";

import { useEffect, useState } from "react";
import { LoaderCircle, Save } from "lucide-react";

type Block = { id?: string; block_key: string; title: string; body: string; is_published: boolean };
const defaultBlock: Block = { block_key: "hero", title: "خاطره‌هایت، زیباتر از همیشه.", body: "از عکس‌های کوچک روزمره تا آلبومی که سال‌ها ورق می‌خورد؛ یک درخواست ساده ثبت کن.", is_published: false };

export function AdminContentManager() {
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [draft, setDraft] = useState<Block>(defaultBlock);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  useEffect(() => {
    fetch("/api/admin/content", { cache: "no-store" }).then(async (response) => ({ response, data: await response.json() as { blocks?: Block[]; error?: string } }))
      .then(({ response, data }) => {
        if (!response.ok) throw new Error(data.error || "محتوا بارگذاری نشد.");
        const rows = data.blocks ?? []; setBlocks(rows);
        const hero = rows.find((block) => block.block_key === "hero"); if (hero) setDraft(hero);
      }).catch((caught) => setError(caught instanceof Error ? caught.message : "ارتباط برقرار نشد."))
      .finally(() => setLoading(false));
  }, []);
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/admin/content", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(draft) });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || "ذخیره انجام نشد.");
      setMessage("محتوا ذخیره شد.");
      setBlocks((current) => current.some((item) => item.block_key === draft.block_key) ? current.map((item) => item.block_key === draft.block_key ? { ...draft } : item) : [...current, draft]);
    } catch (caught) { setError(caught instanceof Error ? caught.message : "ذخیره انجام نشد."); }
    finally { setSaving(false); }
  }
  if (loading) return <div className="admin-empty"><LoaderCircle className="spin" size={17} /> در حال بارگذاری محتوا ...</div>;
  return <div>
    <div className="admin-notice">فقط بلوک «hero» که منتشر شود در صفحه‌ی اصلی جایگزین متن پیش‌فرض خواهد شد. تصاویر همچنان مفهومی‌اند.</div>
    {error ? <p className="form-error">{error}</p> : null}{message ? <p className="form-message">{message}</p> : null}
    <form className="admin-card admin-form" onSubmit={save}>
      <h2>پیام صفحه‌ی اصلی</h2>
      <label className="field"><span>شناسه‌ی محتوا</span><input value={draft.block_key} onChange={(event) => setDraft((current) => ({ ...current, block_key: event.target.value.toLowerCase() }))} pattern="[a-z0-9_-]+" /></label>
      <label className="field"><span>عنوان اصلی</span><input value={draft.title} onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))} maxLength={180} /></label>
      <label className="field"><span>توضیح</span><textarea value={draft.body} onChange={(event) => setDraft((current) => ({ ...current, body: event.target.value }))} maxLength={2000} /></label>
      <label className="admin-checkbox-row"><span><input type="checkbox" checked={draft.is_published} onChange={(event) => setDraft((current) => ({ ...current, is_published: event.target.checked }))} /> انتشار محتوا</span></label>
      <button className="button button--small" type="submit" disabled={saving}>{saving ? <LoaderCircle className="spin" size={14} /> : <Save size={14} />} ذخیره‌ی متن</button>
    </form>
    <section className="admin-card"><h2>بلوک‌های محتوا ({blocks.length.toLocaleString("fa-IR")})</h2>{blocks.map((block) => <div className="admin-order-row" key={block.block_key}><div><strong>{block.title || block.block_key}</strong><span dir="ltr">{block.block_key}</span></div><span className="admin-status">{block.is_published ? "منتشرشده" : "پیش‌نویس"}</span></div>)}</section>
  </div>;
}
