import Link from "next/link";
import { ArrowUpLeft, Phone } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";

export function SiteHeader() {
  return (
    <header className="site-header">
      <BrandMark />
      <nav className="desktop-nav" aria-label="ناوبری اصلی">
        <Link href="/">خانه</Link>
        <Link href="/products">محصولات</Link>
        <Link href="/album">تجربه‌ی آلبوم</Link>
        <a href="#contact">تماس با ما</a>
      </nav>
      <div className="header-actions">
        <a className="header-contact" href="tel:+985138640435">
          <Phone aria-hidden="true" />
          <span>۰۵۱ ۳۸۶۴ ۰۴۳۵</span>
        </a>
        <Link className="header-cta" href="/products">
          شروع سفارش <ArrowUpLeft aria-hidden="true" />
        </Link>
      </div>
    </header>
  );
}
