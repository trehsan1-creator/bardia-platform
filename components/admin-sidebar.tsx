"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BadgeDollarSign, ClipboardList, Files, Handshake, Home, Images, LayoutDashboard, PackageCheck, Settings2, Users } from "lucide-react";

const links = [
  { href: "/admin", label: "داشبورد", Icon: LayoutDashboard },
  { href: "/admin/orders", label: "سفارش‌ها", Icon: ClipboardList },
  { href: "/admin/products", label: "محصولات", Icon: Images },
  { href: "/admin/pricing", label: "قیمت‌گذاری", Icon: BadgeDollarSign },
  { href: "/admin/customers", label: "مشتریان", Icon: Users },
  { href: "/admin/files", label: "فایل‌ها", Icon: Files },
  { href: "/admin/production", label: "تولید", Icon: PackageCheck },
  { href: "/admin/payments", label: "پرداخت‌ها", Icon: BadgeDollarSign },
  { href: "/admin/content", label: "محتوا", Icon: Home },
  { href: "/admin/partnerships", label: "همکاری‌ها", Icon: Handshake },
  { href: "/admin/settings", label: "تنظیمات", Icon: Settings2 },
];

export function AdminSidebar() {
  const pathname = usePathname();
  return <nav className="admin-sidebar" aria-label="ناوبری مدیریت">
    {links.map(({ href, label, Icon }) => {
      const active = href === "/admin" ? pathname === href : pathname.startsWith(href);
      return <Link key={href} href={href} aria-current={active ? "page" : undefined}><Icon aria-hidden="true" /><span>{label}</span></Link>;
    })}
  </nav>;
}
