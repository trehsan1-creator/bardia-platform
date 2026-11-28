import Image from "next/image";
import Link from "next/link";

export function BrandMark({ linked = true }: { linked?: boolean }) {
  const content = (
    <>
      <span className="brand-mark">
        <Image src="/images/bardia-symbol-only.png" alt="" width={746} height={509} priority />
      </span>
      <span className="brand-name">
        <strong>BARDIA</strong>
        <small>لابراتوار تخصصی عکس</small>
      </span>
    </>
  );

  if (!linked) return <span className="brand-lockup">{content}</span>;
  return (
    <Link aria-label="بردیا؛ صفحه‌ی اصلی" className="brand-lockup" href="/">
      {content}
    </Link>
  );
}
