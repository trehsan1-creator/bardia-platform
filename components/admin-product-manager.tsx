"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { LoaderCircle, Plus, Save } from "lucide-react";
import { PRODUCTS } from "@/lib/catalog";

type ProductRow = { id: string; slug: string; name: string; description: string; status: "draft" | "active" | "archived"; is_published: boolean; requires_configuration: boolean; requires_quote: boolean; base_price_toman: number | null; category_id: string | null };
type Draft = { name: string; description: string; status: "draft" | "active" | "archived"; isPublished: boolean; requiresConfiguration: boolean; requiresQuote: boolean; basePriceToman: string };
const imageFor = (slug: string) => PRODUCTS.find((product) => product.slug === slug)?.image ?? "/images/generated/prints-stilllife.webp";

export function AdminProductManager() {
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function load(showSpinner = false) {
    if (showSpinner) setLoading(true);
    try {
      const response = await fetch("/api/admin/products", { cache: "no-store" });
      const result = await response.json() as { products?: ProductRow[]; error?: string };
      if (!response.ok) throw new Error(result.error || "محصول‌ها بارگذاری نشدند.");
      setProducts(result.products ?? []);
      setDrafts(Object.fromEntries((result.products ?? []).map((product) => [product.id, {
        name: product.name, description: product.description, status: product.status, isPublished: product.is_published,
        requiresConfiguration: product.requires_configuration, requiresQuote: product.requires_quote,
        basePriceToman: product.base_price_toman === null ? "" : String(product.base_price_toman),
      }])));
      setError("");
    } catch (caught) { setError(caught instanceof Error ? caught.message : "ارتباط برقرار نشد."); }
    finally { setLoading(false); }
  }
  useEffect(() => { const timer = window.setTimeout(() => { void load(); }, 0); return () => window.clearTimeout(timer); }, []);

  function patchDraft(id: string, update: Partial<Draft>) {
    setDrafts((current) => ({ ...current, [id]: { ...current[id], ...update } }));
  }

  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setMessage(""); setSaving("new");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      const response = await fetch("/api/admin/products", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: form.get("name"), slug: form.get("slug"), categorySlug: form.get("categorySlug"), description: form.get("description") }) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "ساخت محصول انجام نشد.");
      setMessage("پیش‌نویس محصول ساخته شد. تا تکمیل مشخصات و قیمت منتشر نمی‌شود.");
      formElement.reset();
      await load();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "ساخت محصول انجام نشد."); }
    finally { setSaving(null); }
  }

  async function save(id: string) {
    const draft = drafts[id];
    if (!draft) return;
    setSaving(id); setError(""); setMessage("");
    try {
      const response = await fetch(`/api/admin/products/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...draft, basePriceToman: draft.basePriceToman ? Number(draft.basePriceToman) : null }) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "ذخیره محصول انجام نشد.");
      setMessage("تغییرات ذخیره شد."); await load();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "ذخیره انجام نشد."); }
    finally { setSaving(null); }
  }

  if (loading) return <div className="admin-empty"><LoaderCircle className="spin" size={17} /> در حال بارگذاری فهرست ...</div>;
  return <div>
    <div className="admin-notice">قیمت و مشخصات واقعی هنوز دریافت نشده‌اند. انتشار فقط پس از تکمیل مشخصات ممکن است؛ قیمت را صرفاً وقتی ثبت کنید که لابراتوار آن را تأیید کرده باشد.</div>
    {error ? <p className="form-error" role="alert">{error}</p> : null}{message ? <p className="form-message" role="status">{message}</p> : null}
    <section className="admin-card"><h2>افزودن پیش‌نویس محصول</h2><form className="admin-create-product" onSubmit={create}>
      <label className="field"><span>نام محصول</span><input name="name" required minLength={2} maxLength={120} /></label>
      <label className="field"><span>شناسه‌ی لاتین</span><input name="slug" required pattern="[a-z0-9][a-z0-9-]{1,79}" dir="ltr" placeholder="custom-photo-gift" /></label>
      <label className="field"><span>دسته</span><select name="categorySlug"><option value="prints">چاپ عکس</option><option value="boards">تخته‌شاسی</option><option value="albums">آلبوم / فتوبوک</option></select></label>
      <label className="field admin-description-field"><span>توضیحات</span><textarea name="description" maxLength={2000} /></label>
      <button className="button button--small" type="submit" disabled={saving === "new"}>{saving === "new" ? <LoaderCircle className="spin" size={14} /> : <Plus size={14} />} ساخت پیش‌نویس</button>
    </form></section>
    <section className="admin-card"><h2>کاتالوگ ({products.length.toLocaleString("fa-IR")})</h2>
      {products.length ? <div className="admin-product-list">{products.map((product) => {
        const draft = drafts[product.id]; if (!draft) return null;
        return <article className="admin-product-edit" key={product.id}>
          <div className="admin-product-summary"><Image src={imageFor(product.slug)} alt="" width={68} height={68} /><div><strong>{product.name}</strong><span dir="ltr">/{product.slug}</span><small>{product.is_published ? "منتشرشده" : "پیش‌نویس · نیازمند پیکربندی"}</small></div></div>
          <div className="admin-edit-grid">
            <label className="field"><span>نام</span><input value={draft.name} onChange={(event) => patchDraft(product.id, { name: event.target.value })} /></label>
            <label className="field"><span>وضعیت</span><select value={draft.status} onChange={(event) => patchDraft(product.id, { status: event.target.value as Draft["status"] })}><option value="draft">پیش‌نویس</option><option value="active">فعال</option><option value="archived">بایگانی</option></select></label>
          </div>
          <label className="field"><span>توضیحات</span><textarea value={draft.description} onChange={(event) => patchDraft(product.id, { description: event.target.value })} maxLength={2000} /></label>
          <div className="admin-checkbox-row">
            <label><input type="checkbox" checked={draft.requiresConfiguration} onChange={(event) => patchDraft(product.id, { requiresConfiguration: event.target.checked })} /> نیازمند تکمیل مشخصات</label>
            <label><input type="checkbox" checked={draft.requiresQuote} onChange={(event) => patchDraft(product.id, { requiresQuote: event.target.checked })} /> قیمت پس از استعلام</label>
            <label><input type="checkbox" checked={draft.isPublished} onChange={(event) => patchDraft(product.id, { isPublished: event.target.checked })} /> انتشار در کاتالوگ</label>
          </div>
          <div className="admin-edit-grid"><label className="field"><span>قیمت پایه (تومان؛ فقط قیمت تأییدشده)</span><input type="number" min="0" inputMode="numeric" disabled={draft.requiresQuote} value={draft.basePriceToman} onChange={(event) => patchDraft(product.id, { basePriceToman: event.target.value })} placeholder="ثبت نشده" /></label><div className="admin-save-area"><button className="button button--small" type="button" onClick={() => save(product.id)} disabled={saving === product.id}>{saving === product.id ? <LoaderCircle className="spin" size={14} /> : <Save size={14} />} ذخیره</button></div></div>
        </article>;
      })}</div> : <div className="admin-empty">محصولی ثبت نشده است.</div>}
    </section>
  </div>;
}
