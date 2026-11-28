"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

export function AdminLogoutButton() {
  const router = useRouter();
  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  }
  return <button className="admin-logout" type="button" onClick={logout} aria-label="خروج از پنل"><LogOut size={14} aria-hidden="true" /><span>خروج</span></button>;
}
