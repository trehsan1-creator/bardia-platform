import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Info } from "lucide-react";
import { AlbumViewer } from "@/components/album-viewer";

export const metadata: Metadata = { title: "تجربه‌ی آلبوم" };

export default function AlbumPage() {
  return (
    <div className="page-wrap">
      <header className="page-heading album-page-intro">
        <div>
          <span className="section-kicker">صفحه‌ها را لمس کن</span>
          <h1>آلبومت را پیش از سفارش ورق بزن.</h1>
          <p>یک پیش‌نمایش سه‌بعدی سبک و تعاملی؛ برای دیدن تجربه، نه تضمین رنگ یا مشخصات فیزیکی.</p>
        </div>
        <Link className="text-link" href="/products/photo-albums">جزئیات آلبوم <ArrowLeft aria-hidden="true" /></Link>
      </header>
      <AlbumViewer />
      <div className="album-prompt">
        <div><strong>اندازه، تعداد صفحه و جلد هنوز نهایی نیستند.</strong><p>ترجیحات خود را ثبت کنید تا قبل از تأیید سفارش بررسی شوند.</p></div>
        <Link className="button button--small" href="/products/photo-albums">شروع درخواست آلبوم <ArrowLeft aria-hidden="true" /></Link>
      </div>
      <p className="field-help" style={{ display: "flex", gap: 8, alignItems: "center", marginBlock: 17 }}><Info size={14} aria-hidden="true" />نمایشگر از عکس‌های مفهومی استفاده می‌کند؛ نتیجه‌ی چاپ به فایل، متریال و شرایط تولید بستگی دارد.</p>
    </div>
  );
}
