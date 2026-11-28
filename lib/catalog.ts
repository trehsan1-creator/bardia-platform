export type Product = {
  slug: string;
  name: string;
  eyebrow: string;
  description: string;
  longDescription: string;
  image: string;
  category: string;
  tag: string;
  accent: string;
  imageAlt: string;
  requestFields: string[];
};

/**
 * These are category-level product drafts, not a final production catalog.
 * We deliberately do not show prices, standard sizes, or material claims until
 * the laboratory confirms its current specifications.
 */
export const PRODUCTS: Product[] = [
  {
    slug: "photo-prints",
    name: "چاپ عکس",
    eyebrow: "برای لحظه‌های ماندگار",
    description: "عکس‌هایی برای قاب، آلبوم و لحظه‌های هر روز.",
    longDescription:
      "ابعاد، نوع کاغذ و جزئیات چاپ پیش از نهایی‌شدن سفارش با شما بررسی می‌شود. فایل‌های اصلی را پس از ثبت درخواست می‌توانید به‌صورت خصوصی بارگذاری کنید.",
    image: "/images/generated/prints-stilllife.webp",
    category: "چاپ عکس",
    tag: "چاپ حرفه‌ای",
    accent: "mint",
    imageAlt: "چند عکس چاپ‌شده روی کاغذ روشن در نور طبیعی",
    requestFields: ["ابعاد مدنظر", "تعداد تقریبی", "توضیحات فایل"],
  },
  {
    slug: "photo-boards",
    name: "تخته‌شاسی",
    eyebrow: "یک قاب از خانه‌ی شما",
    description: "تصویر منتخب‌تان را به بخشی از فضای خانه تبدیل کنید.",
    longDescription:
      "ابعاد، جنس و روش نصب تخته‌شاسی در حال نهایی‌سازی است. درخواست شما ثبت می‌شود و تیم لابراتوار پیش از تأیید قیمت و تولید با شما هماهنگ می‌کند.",
    image: "/images/generated/wall-art.webp",
    category: "تخته‌شاسی",
    tag: "سفارش اختصاصی",
    accent: "sand",
    imageAlt: "یک تصویر منظره در فضای روشن خانه روی کنسول چوبی",
    requestFields: ["ابعاد مدنظر", "محل استفاده", "توضیحات نصب"],
  },
  {
    slug: "photo-albums",
    name: "آلبوم و فتوبوک",
    eyebrow: "داستانی که ورق می‌خورد",
    description: "خاطره‌ها را از قاب صفحه‌نمایش بیرون بیاورید.",
    longDescription:
      "برای آلبوم، تعداد صفحه، اندازه و پوشش جلد را به‌صورت ترجیح اولیه ثبت کنید. گزینه‌های واقعی و قیمت قبل از هر پرداخت با شما تأیید خواهد شد.",
    image: "/images/generated/album-hero.webp",
    category: "آلبوم عکس",
    tag: "تجربه‌ی ورق‌زدن",
    accent: "teal",
    imageAlt: "آلبوم عکس باز روی میز سنگی در نور گرم استودیو",
    requestFields: ["اندازه‌ی مدنظر", "تعداد صفحه‌ی تقریبی", "جنس جلد مدنظر"],
  },
];

export const MATERIAL_CONCEPTS = [
  { name: "کتان", tone: "linen" },
  { name: "مخمل", tone: "velvet" },
  { name: "چرم", tone: "leather" },
  { name: "جیر", tone: "suede" },
] as const;

export function getProduct(slug: string) {
  return PRODUCTS.find((product) => product.slug === slug);
}
