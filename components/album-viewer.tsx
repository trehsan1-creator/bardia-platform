"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { MATERIAL_CONCEPTS } from "@/lib/catalog";

const spreads = [
  ["/images/generated/prints-stilllife.webp", "/images/generated/album-hero.webp"],
  ["/images/generated/album-hero.webp", "/images/generated/wall-art.webp"],
  ["/images/generated/wall-art.webp", "/images/generated/prints-stilllife.webp"],
];

export function AlbumViewer() {
  const [page, setPage] = useState(0);
  const [turn, setTurn] = useState<"next" | "previous" | "none">("none");
  const [material, setMaterial] = useState("کتان");
  const touchStartX = useRef<number | null>(null);

  function turnPage(direction: "next" | "previous") {
    if (turn !== "none") return;
    if (direction === "next" && page === spreads.length - 1) return;
    if (direction === "previous" && page === 0) return;
    setTurn(direction);
    window.setTimeout(() => {
      setPage((current) => direction === "next" ? Math.min(current + 1, spreads.length - 1) : Math.max(current - 1, 0));
      setTurn("none");
    }, 650);
  }

  const spread = spreads[page];
  const turnImage = turn === "next" ? spreads[Math.min(page + 1, spreads.length - 1)][0] : spreads[Math.max(page - 1, 0)][1];

  return (
    <div className="album-viewer-wrap">
      <div
        className="album-stage"
        role="group"
        aria-label="نمایش تعاملی آلبوم عکس نمونه؛ برای ورق زدن از دکمه‌ها استفاده کنید"
        onTouchStart={(event) => { touchStartX.current = event.changedTouches[0]?.clientX ?? null; }}
        onTouchEnd={(event) => {
          if (touchStartX.current === null) return;
          const delta = event.changedTouches[0].clientX - touchStartX.current;
          if (Math.abs(delta) > 42) turnPage(delta < 0 ? "next" : "previous");
          touchStartX.current = null;
        }}
      >
        <div className={`album-scene${page === spreads.length - 1 ? " is-back" : ""}`}>
          <div className="album-cover-back" style={{ background: material === "مخمل" ? "linear-gradient(140deg,#4b7168,#173b38)" : material === "چرم" ? "linear-gradient(140deg,#a47752,#684832)" : material === "جیر" ? "linear-gradient(140deg,#c4a88d,#88735f)" : "linear-gradient(140deg,#8caaa0,#3c625b)" }} />
          <div className="album-page-leaf left">
            <Image src={spread[0]} alt="صفحه‌ی سمت چپ آلبوم مفهومی" fill sizes="35vw" />
          </div>
          <div className="album-page-leaf right">
            <Image src={spread[1]} alt="صفحه‌ی سمت راست آلبوم مفهومی" fill sizes="35vw" />
            <span className="album-spread-caption">یک قاب، یک لحظه، یک داستان</span>
          </div>
          <div className="album-spine" />
          {turn !== "none" ? (
            <div className={`album-turner${turn === "next" ? " turn-next" : " turn-previous"}`}>
              <div className="turn-front"><Image src={turn === "next" ? spread[1] : spread[0]} alt="" fill sizes="35vw" /></div>
              <div className="turn-back"><Image src={turnImage} alt="" fill sizes="35vw" /></div>
            </div>
          ) : null}
        </div>
        <div className="album-controls">
          <button type="button" onClick={() => turnPage("previous")} disabled={page === 0 || turn !== "none"} aria-label="صفحه‌ی قبل"><ArrowRight aria-hidden="true" /></button>
          <span>{page + 1} از {spreads.length} · برای ورق‌زدن بکشید</span>
          <button type="button" onClick={() => turnPage("next")} disabled={page === spreads.length - 1 || turn !== "none"} aria-label="صفحه‌ی بعد"><ArrowLeft aria-hidden="true" /></button>
        </div>
      </div>
      <aside className="album-settings">
        <div>
          <span className="section-kicker">یک نمونه‌ی تعاملی</span>
          <h2>قصه‌ی عکس‌ها را ورق بزن.</h2>
        </div>
        <p>این مدل سه‌بعدی برای نمایش حسِ ورق‌زدن ساخته شده؛ تصویرها، اندازه و بافت جلد، نمونه‌های مفهومی‌اند و رنگ روی نمایشگر، معیار رنگ چاپ نیست.</p>
        <div>
          <h3 className="footer-heading">رنگِ مفهومی جلد</h3>
          <div className="material-choice-list">
            {MATERIAL_CONCEPTS.map(({ name, tone }) => (
              <button key={tone} type="button" className="material-choice" aria-pressed={material === name} onClick={() => setMaterial(name)}>
                <span>{name}</span><small>نمایش مفهومی</small>
              </button>
            ))}
          </div>
        </div>
        <div className="concept-disclaimer">این جنس‌ها صرفاً انتخاب‌های تصویری هستند. پیش از هر سفارش، موجودی، نوع جلد و امکان تولید واقعی باید با لابراتوار بررسی شود.</div>
        <Link className="button" href="/products/photo-albums">ثبت ترجیحات آلبوم <ArrowLeft aria-hidden="true" /></Link>
      </aside>
    </div>
  );
}
