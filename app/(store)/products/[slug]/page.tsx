import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpLeft, Info } from "lucide-react";
import { getProduct, PRODUCTS } from "@/lib/catalog";
import { ProductConfigurator } from "@/components/product-configurator";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return PRODUCTS.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = getProduct(slug);
  return { title: product?.name ?? "محصول" };
}

export default async function ProductDetailPage({ params }: Props) {
  const { slug } = await params;
  const product = getProduct(slug);
  if (!product) notFound();

  return (
    <div className="page-wrap">
      <nav className="catalog-tools" aria-label="مسیر صفحه">
        <Link href="/products">محصولات</Link><span> / </span><strong>{product.name}</strong>
      </nav>
      <section className="product-detail-grid">
        <div className="detail-image">
          <Image src={product.image} alt={product.imageAlt} fill priority sizes="(max-width:680px) 100vw, 52vw" />
          <div className="detail-image-note">تصویر مفهومی برای نمایش حال‌وهواست؛ نمونه‌ی نهایی تولید نیست.</div>
        </div>
        <div className="detail-copy">
          <span className="section-kicker">{product.eyebrow}</span>
          <h1>{product.name}</h1>
          <p>{product.longDescription}</p>
          <div className="detail-note"><Info aria-hidden="true" /><span>قیمت و مشخصات این محصول هنوز از لابراتوار تأیید نشده‌اند. این فرم فقط درخواست شما را جمع‌آوری می‌کند؛ پرداخت پس از اعلام و تأیید قیمت انجام می‌شود.</span></div>
          {product.slug === "photo-albums" ? (
            <Link className="text-link" style={{ marginTop: 16 }} href="/album">آلبوم نمونه را سه‌بعدی ورق بزن <ArrowUpLeft aria-hidden="true" /></Link>
          ) : null}
          <ProductConfigurator product={product} />
        </div>
      </section>
    </div>
  );
}
