import Image from "next/image";
import Link from "next/link";
import { ArrowUpLeft, Check, ChevronDown, HeartHandshake, Leaf, PhoneCall, ShieldCheck, Sparkles } from "lucide-react";
import { ProductCard } from "@/components/product-card";
import { PartnershipForm } from "@/components/partnership-form";
import { PRODUCTS } from "@/lib/catalog";
import { createSupabaseServer } from "@/lib/supabase/server";

export default async function HomePage() {
  let heroContent: { title: string | null; body: string | null } | null = null;
  try {
    const client = await createSupabaseServer();
    if (client) {
      const { data } = await client.from("content_blocks").select("title,body").eq("block_key", "hero").eq("is_published", true).maybeSingle();
      heroContent = data;
    }
  } catch {
    heroContent = null;
  }
  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <span className="hero-kicker"><span className="dot" /> لابراتوار تخصصی عکس · مشهد</span>
          <h1 id="hero-title">{heroContent?.title ? <span className="hero-cms-title">{heroContent.title}</span> : <>خاطره‌هایت،<br /><em>زیباتر از همیشه.</em></>}</h1>
          <p className="hero-description">
            {heroContent?.body || "از عکس‌های کوچک روزمره تا آلبومی که سال‌ها ورق می‌خورد؛ یک درخواست ساده ثبت کن و انتخاب‌های نهایی را با خیال راحت هماهنگ کن."}
          </p>
          <div className="hero-actions">
            <Link className="button" href="/products">دیدن محصولات <ArrowUpLeft aria-hidden="true" /></Link>
            <Link className="button button--light" href="/album">ورق‌زدن آلبوم نمونه</Link>
          </div>
          <div className="hero-note"><span className="note-icon"><ShieldCheck aria-hidden="true" /></span><span>قیمت و مشخصات، پیش از پرداخت با شما تأیید می‌شود.</span></div>
        </div>
        <div>
          <div className="hero-visual">
            <Image src="/images/generated/album-hero.webp" alt="آلبوم عکس باز در نور طبیعی روی میز روشن" fill priority sizes="(max-width: 680px) 100vw, 52vw" />
            <div className="hero-roundel"><div><strong>B.</strong>نگه‌دار<br />برای همیشه</div></div>
            <div className="hero-photo-label"><strong>هر صفحه، یک تکه از شما</strong><span>یک تصویر مفهومی برای الهام‌گرفتن</span></div>
          </div>
          <div className="hero-scroll"><span>برای کشف بیشتر پایین برو</span><ChevronDown size={15} aria-hidden="true" /></div>
        </div>
      </section>

      <div className="promise-strip" aria-label="وعده‌ی بردیا">
        <div className="promise-item"><Sparkles aria-hidden="true" /><span>توجه به جزئیات هر تصویر</span></div>
        <div className="promise-item"><HeartHandshake aria-hidden="true" /><span>هماهنگی پیش از تولید</span></div>
        <div className="promise-item"><Leaf aria-hidden="true" /><span>انتخاب آگاهانه، بدون عجله</span></div>
      </div>

      <section className="section page-wrap" aria-labelledby="products-title">
        <div className="section-top">
          <div>
            <span className="section-kicker">برای خاطره‌هایی که می‌مانند</span>
            <h2 className="section-heading" id="products-title">هر عکس، راهی برای دوباره دیدن.</h2>
          </div>
          <div>
            <p className="section-intro">دسته‌ی محصول را انتخاب کن؛ جزئیات واقعی و قیمت پیش از نهایی‌شدن سفارش با تو تأیید می‌شود.</p>
            <Link className="text-link" href="/products">همه‌ی محصولات <ArrowUpLeft aria-hidden="true" /></Link>
          </div>
        </div>
        <div className="product-grid">
          {PRODUCTS.map((product) => <ProductCard key={product.slug} product={product} />)}
        </div>
      </section>

      <section className="section material-section page-wrap" aria-labelledby="materials-title">
        <div className="material-panel">
          <div className="material-panel-copy">
            <span className="section-kicker">لمسِ یک خاطره</span>
            <h2 id="materials-title">جنس و جزئیات، بخشی از داستان‌اند.</h2>
            <p>درباره‌ی بافت و حال‌وهوایی که دوست داری با ما گفت‌وگو کن. نمونه‌های این بخش فقط الهام بصری‌اند؛ متریال‌های قابل سفارش پس از تأیید لابراتوار مشخص می‌شوند.</p>
          </div>
          <div className="material-chips" aria-label="نمونه‌های مفهومی بافت">
            <div className="material-chip linen">کتان <span>نمونه‌ی مفهومی</span></div>
            <div className="material-chip velvet">مخمل <span>نمونه‌ی مفهومی</span></div>
            <div className="material-chip leather">چرم <span>نمونه‌ی مفهومی</span></div>
            <div className="material-chip suede">جیر <span>نمونه‌ی مفهومی</span></div>
            <p className="material-disclaimer">نام‌ها برای الهام‌گرفتن هستند؛ موجودی و امکان تولید هر جنس باید پیش از ثبت سفارش تأیید شود.</p>
          </div>
        </div>
      </section>

      <section className="section page-wrap" aria-labelledby="inspiration-title" style={{ paddingTop: 12 }}>
        <div className="section-top">
          <div>
            <span className="section-kicker">الهام برای قاب بعدی</span>
            <h2 className="section-heading" id="inspiration-title">تصویرها را فقط نگه ندار؛ زندگی‌شان کن.</h2>
          </div>
          <p className="section-intro">عکس‌های این صفحه صحنه‌پردازی مفهومی هستند، نه نمونه‌ی قطعی محصولات تولیدشده.</p>
        </div>
        <div className="inspiration-grid">
          <Link className="inspiration-card" href="/album">
            <Image src="/images/generated/album-hero.webp" alt="صفحات یک آلبوم عکس مفهومی" fill sizes="(max-width:680px) 100vw, 60vw" loading="lazy" />
            <div className="inspiration-copy"><span>یک تجربه‌ی تعاملی</span><h3>آلبوم نمونه را ورق بزن</h3></div>
          </Link>
          <Link className="inspiration-card" href="/products/photo-boards">
            <Image src="/images/generated/wall-art.webp" alt="تصویر مفهومی یک تخته‌شاسی در فضای خانه" fill sizes="(max-width:680px) 100vw, 40vw" loading="lazy" />
            <div className="inspiration-copy"><span>از قاب تا دیوار</span><h3>یک منظره، یک جای تازه</h3></div>
          </Link>
        </div>
      </section>

      <section className="section trust-section" aria-labelledby="trust-title">
        <div className="page-wrap trust-inner">
          <div>
            <span className="section-kicker">سفارش با اطمینان</span>
            <h2 className="section-heading" id="trust-title">هیچ جزئیاتی قبل از تأیید تو قطعی نمی‌شود.</h2>
            <p className="section-intro">هنوز اندازه یا نوع کاغذ را نمی‌دانی؟ مشکلی نیست. درخواست را ثبت کن؛ تیم بردیا جزئیات قابل اجرا و هزینه‌ی نهایی را پیش از پرداخت با تو هماهنگ می‌کند.</p>
            <div className="trust-note"><Check aria-hidden="true" /><span>بدون قیمت‌گذاری حدسی و بدون پرداختِ تأییدنشده</span></div>
          </div>
          <div className="trust-steps">
            <div className="trust-step"><span>۰۱</span><strong>محصول را انتخاب کن</strong><p>چاپ عکس، تخته‌شاسی یا آلبوم.</p></div>
            <div className="trust-step"><span>۰۲</span><strong>ترجیحت را بنویس</strong><p>ابعاد و جزئیات را هرقدر می‌دانی ثبت کن.</p></div>
            <div className="trust-step"><span>۰۳</span><strong>فایل را امن بفرست</strong><p>فایل اصلی به‌صورت خصوصی دریافت می‌شود.</p></div>
            <div className="trust-step"><span>۰۴</span><strong>تأیید و ادامه</strong><p>هزینه و مشخصات قبل از پرداخت هماهنگ می‌شود.</p></div>
          </div>
        </div>
      </section>

      <section className="partner-section page-wrap" aria-labelledby="partner-title">
        <div className="partner-card">
          <div>
            <span className="section-kicker">برای عکاسان و آتلیه‌ها</span>
            <h2 id="partner-title">همکاری حرفه‌ای، با گفت‌وگوی ساده شروع می‌شود.</h2>
            <p>اگر عکاس یا صاحب آتلیه هستی، مشخصاتت را بفرست تا درباره‌ی شکل همکاری مناسب صحبت کنیم. این نسخه، پرتال همکاری جداگانه ندارد.</p>
          </div>
          <a className="button button--light" href="#partnership-form">درخواست همکاری <ArrowUpLeft aria-hidden="true" /></a>
        </div>
        <div id="partnership-form" className="partnership-form-wrap">
          <div className="partnership-intro"><PhoneCall aria-hidden="true" /><span>یا مستقیم تماس بگیر: <a href="tel:+985138640435">۰۵۱ ۳۸۶۴ ۰۴۳۵</a></span></div>
          <PartnershipForm />
        </div>
      </section>
    </>
  );
}
