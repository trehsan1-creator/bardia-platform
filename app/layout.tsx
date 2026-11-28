import type { Metadata, Viewport } from "next";
import "@fontsource/vazirmatn/400.css";
import "@fontsource/vazirmatn/500.css";
import "@fontsource/vazirmatn/600.css";
import "@fontsource/vazirmatn/700.css";
import "@/app/globals.css";

export const metadata: Metadata = {
  title: {
    default: "BARDIA | خاطره‌هایت، زیباتر چاپ می‌شوند",
    template: "%s | BARDIA",
  },
  description:
    "چاپ عکس، تخته‌شاسی و آلبوم عکس در لابراتوار تخصصی بردیا؛ مشهد، بلوار دانش‌آموز.",
  applicationName: "Bardia Photo Lab",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Bardia",
  },
  formatDetection: { telephone: false },
  icons: {
    icon: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
  },
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: "#315f5c",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fa-IR" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
