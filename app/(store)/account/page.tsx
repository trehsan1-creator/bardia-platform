import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpLeft, LockKeyhole, Phone } from "lucide-react";

export const metadata: Metadata = { title: "حساب من" };

export default function AccountPage() {
  return (
    <div className="page-wrap">
      <header className="page-heading"><span className="section-kicker">ساده و امن</span><h1>حساب کاربری</h1><p>برای دیدن محصولات و ثبت درخواست سفارش، ساخت حساب لازم نیست.</p></header>
      <div className="account-grid">
        <section className="panel"><div className="empty-state-icon"><LockKeyhole aria-hidden="true" /></div><h2>بدون ساخت حساب شروع کن</h2><p>سفارش مهمان ثبت می‌شود. پیگیری سفارش با یک دسترسی خصوصی روی همین دستگاه انجام می‌شود؛ اطلاعات عکس‌ها عمومی نیست.</p><Link className="button button--small" href="/products">دیدن محصولات <ArrowUpLeft aria-hidden="true" /></Link></section>
        <section className="panel"><div className="empty-state-icon"><Phone aria-hidden="true" /></div><h2>نیاز به راهنمایی داری؟</h2><p>برای آگاهی از مشخصات واقعی محصولات یا هماهنگی سفارش، مستقیم با لابراتوار بردیا تماس بگیر.</p><a className="button button--light button--small" href="tel:+985138640435">۰۵۱ ۳۸۶۴ ۰۴۳۵</a></section>
      </div>
    </div>
  );
}
