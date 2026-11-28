import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowUpLeft } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { BottomNav } from "@/components/bottom-nav";
import { InstallApp } from "@/components/install-app";
import { BrandMark } from "@/components/brand-mark";

export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <div className="app-shell">
      <SiteHeader />
      <main>{children}</main>
      <footer className="site-footer" id="contact">
        <div className="page-wrap">
          <div className="footer-grid">
            <div className="footer-about">
              <BrandMark />
              <p>
                از یک عکس کوچک تا آلبومی برای سال‌های بعد؛ درخواست‌تان را ثبت کنید تا جزئیات،
                امکان تولید و قیمت پیش از نهایی‌شدن با شما هماهنگ شود.
              </p>
            </div>
            <div>
              <h2 className="footer-heading">راه‌های ارتباطی</h2>
              <div className="footer-links">
                <a href="tel:+985138640435" dir="ltr">۰۵۱ ۳۸۶۴ ۰۴۳۵</a>
                <a href="https://t.me/bardiaphotolab" target="_blank" rel="noreferrer">تلگرام بردیا</a>
                <a href="https://instagram.com/bardia_photolab" target="_blank" rel="noreferrer">اینستاگرام @bardia_photolab</a>
              </div>
            </div>
            <div>
              <h2 className="footer-heading">نشانی لابراتوار</h2>
              <div className="footer-links">
                <span>مشهد، بلوار دانش‌آموز</span>
                <span>بین دانش‌آموز ۴ و ۶</span>
                <Link className="text-link" href="/products">دیدن محصولات <ArrowUpLeft aria-hidden="true" /></Link>
              </div>
            </div>
          </div>
          <div className="footer-meta">
            <span>© BARDIA Photo Lab</span>
            <span>تصاویر این صفحه مفهومی هستند و نمونه‌ی قطعی محصول یا متریال محسوب نمی‌شوند.</span>
          </div>
        </div>
      </footer>
      <BottomNav />
      <InstallApp />
    </div>
  );
}
