"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowUpLeft, LoaderCircle, ShieldCheck } from "lucide-react";

export function AdminLoginForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const data = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: data.get("username"), password: data.get("password") }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "ورود ناموفق بود.");
      router.replace("/admin");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "نام کاربری یا گذرواژه درست نیست.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="admin-form" onSubmit={submit}>
      <div className="field"><label htmlFor="username">نام کاربری</label><input id="username" name="username" required minLength={3} maxLength={48} autoComplete="username" dir="ltr" /></div>
      <div className="field"><label htmlFor="password">گذرواژه</label><input id="password" name="password" type="password" required minLength={12} maxLength={128} autoComplete="current-password" dir="ltr" /></div>
      {error ? <p className="form-error" role="alert">{error}</p> : null}
      <button className="button" type="submit" disabled={busy}>{busy ? <LoaderCircle className="spin" aria-hidden="true" /> : <ArrowUpLeft aria-hidden="true" />} ورود امن</button>
      <p className="admin-auth-footer"><ShieldCheck size={13} aria-hidden="true" /> ورود مدیر از Supabase Auth استفاده می‌کند. ثبت‌نام عمومی مدیر غیرفعال است.</p>
      <Link className="text-link" href="/">بازگشت به فروشگاه</Link>
    </form>
  );
}
