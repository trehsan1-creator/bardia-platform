"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpLeft, Check, LoaderCircle } from "lucide-react";
import type { Product } from "@/lib/catalog";
import { readOrderDraft, writeOrderDraft, type OrderDraftItem } from "@/lib/order-draft";

export function ProductConfigurator({ product }: { product: Product }) {
  const router = useRouter();
  const [quantity, setQuantity] = useState("1");
  const [dimensions, setDimensions] = useState("");
  const [material, setMaterial] = useState("");
  const [pages, setPages] = useState("");
  const [finishing, setFinishing] = useState("");
  const [note, setNote] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  function addToRequest(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    const item: OrderDraftItem = {
      id: crypto.randomUUID(),
      productSlug: product.slug,
      productName: product.name,
      quantity: Math.max(1, Math.min(500, Number(quantity) || 1)),
      dimensions: dimensions.trim(),
      material: material.trim(),
      pages: pages.trim(),
      finishing: finishing.trim(),
      note: note.trim(),
    };
    writeOrderDraft([...readOrderDraft(), item]);
    setSaved(true);
    window.setTimeout(() => router.push("/checkout"), 500);
  }

  return (
    <form className="configurator" onSubmit={addToRequest}>
      <div className="form-row">
        <div className="field">
          <label htmlFor="product-dimensions">{product.slug === "photo-albums" ? "اندازه‌ی مدنظر" : "ابعاد مدنظر"}</label>
          <input id="product-dimensions" value={dimensions} onChange={(event) => setDimensions(event.target.value)} maxLength={80} placeholder="در صورت اطلاع بنویسید" />
        </div>
        <div className="field">
          <label htmlFor="product-quantity">تعداد تقریبی</label>
          <input id="product-quantity" type="number" inputMode="numeric" min="1" max="500" required value={quantity} onChange={(event) => setQuantity(event.target.value)} />
        </div>
      </div>
      {product.slug === "photo-albums" ? (
        <div className="form-row">
          <div className="field">
            <label htmlFor="album-pages">تعداد صفحه‌ی تقریبی</label>
            <input id="album-pages" value={pages} onChange={(event) => setPages(event.target.value)} maxLength={40} placeholder="مثلاً اگر ترجیحی دارید" />
          </div>
          <div className="field">
            <label htmlFor="album-cover">جنس جلد مدنظر</label>
            <input id="album-cover" value={material} onChange={(event) => setMaterial(event.target.value)} maxLength={80} placeholder="ترجیح‌تان را بنویسید" />
          </div>
        </div>
      ) : (
        <div className="field">
          <label htmlFor="product-material">{product.slug === "photo-boards" ? "جزئیات یا جنس مدنظر" : "نوع کاغذ یا توضیح مدنظر"}</label>
          <input id="product-material" value={material} onChange={(event) => setMaterial(event.target.value)} maxLength={100} placeholder="اگر انتخابی دارید، بنویسید" />
        </div>
      )}
      <div className="field">
        <label htmlFor="product-finishing">پرداخت یا تکمیل نهایی (اختیاری)</label>
        <input id="product-finishing" value={finishing} onChange={(event) => setFinishing(event.target.value)} maxLength={120} placeholder="جزئیات دلخواه شما" />
      </div>
      <div className="field">
        <label htmlFor="product-note">یادداشت برای لابراتوار</label>
        <textarea id="product-note" value={note} onChange={(event) => setNote(event.target.value)} maxLength={600} placeholder="هر نکته‌ای که برای بررسی سفارش لازم است" />
        <span className="field-help">ترجیحات شما قطعی نیستند؛ امکان تولید و مشخصات نهایی پیش از پرداخت تأیید می‌شوند.</span>
      </div>
      <button className="button" type="submit" disabled={busy}>
        {saved ? <Check aria-hidden="true" /> : busy ? <LoaderCircle className="spin" aria-hidden="true" /> : <ArrowUpLeft aria-hidden="true" />}
        {saved ? "افزوده شد" : "ثبت ترجیحات و ادامه"}
      </button>
    </form>
  );
}
