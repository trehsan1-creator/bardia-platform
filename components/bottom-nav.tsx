"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CircleUserRound, House, Images, PackageSearch } from "lucide-react";

const items = [
  { href: "/", label: "خانه", Icon: House },
  { href: "/products", label: "محصولات", Icon: Images },
  { href: "/orders", label: "سفارش‌ها", Icon: PackageSearch },
  { href: "/account", label: "حساب من", Icon: CircleUserRound },
];

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav className="bottom-nav" aria-label="ناوبری پایین">
      {items.map(({ href, label, Icon }) => {
        const selected = href === "/" ? pathname === "/" : pathname.startsWith(href);
        return (
          <Link href={href} key={href} aria-current={selected ? "page" : undefined}>
            <Icon aria-hidden="true" />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
