import type { Metadata } from "next";
import { ProductCard } from "@/components/product-card";
import { PRODUCTS } from "@/lib/catalog";

export const metadata: Metadata = { title: "محصولات" };

export default function ProductsPage() {
  return (
    <div className="page-wrap catalog-list">
      <header className="page-heading">
        <span className="section-kicker">انتخاب با شماست</span>
        <h1>برای هر خاطره، یک قاب تازه.</h1>
        <p>محصولی را انتخاب کنید تا ترجیحات خود را ثبت کنید. فهرست قیمت و مشخصات تولید در حال تکمیل است؛ هیچ هزینه‌ای پیش از تأیید نهایی از شما دریافت نمی‌شود.</p>
      </header>
      <div className="catalog-tools"><strong>محصولات بردیا</strong><span>قیمت‌ها پس از تأیید لابراتوار اعلام می‌شوند</span></div>
      <div className="product-grid">
        {PRODUCTS.map((product) => <ProductCard key={product.slug} product={product} />)}
      </div>
      <div className="empty-state" style={{ marginTop: 34 }}>
        <div className="empty-state-icon">✦</div>
        <h2>محصولی را پیدا نکردید؟</h2>
        <p>برای محصول شخصی‌سازی‌شده یا جزئیات بیشتر، مستقیم با لابراتوار تماس بگیرید.</p>
        <a className="button button--small" href="tel:+985138640435">تماس با بردیا</a>
      </div>
    </div>
  );
}
