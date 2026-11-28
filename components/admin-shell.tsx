import type { ReactNode } from "react";
import { Activity } from "lucide-react";
import type { AdminIdentity } from "@/lib/admin-auth";
import { BrandMark } from "@/components/brand-mark";
import { AdminLogoutButton } from "@/components/admin-logout-button";
import { AdminSidebar } from "@/components/admin-sidebar";

export function AdminShell({ admin, title, subtitle, children }: { admin: AdminIdentity; title: string; subtitle?: string; children: ReactNode }) {
  return (
    <div className="admin-root">
      <header className="admin-topbar">
        <BrandMark />
        <div className="admin-topbar-user"><span className="admin-live-dot" /><span>{admin.full_name}</span><AdminLogoutButton /></div>
      </header>
      <div className="admin-layout">
        <AdminSidebar />
        <main className="admin-main">
          <div className="admin-page-title"><div><h1>{title}</h1>{subtitle ? <p>{subtitle}</p> : null}</div><span className="admin-scope"><Activity size={13} aria-hidden="true" /> محیط مدیریت</span></div>
          {children}
        </main>
      </div>
    </div>
  );
}
