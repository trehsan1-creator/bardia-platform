"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowUpLeft, LoaderCircle, ShieldCheck } from "lucide-react";

type SetupState = "loading" | "available" | "used" | "unavailable";

export function AdminSetupForm() {
  const router = useRouter();
  const [state, setState] = useState<SetupState>("loading");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/admin/bootstrap", { cache: "no-store" })
      .then(async (response) => ({ response, data: await response.json() as { available?: boolean } }))
      .then(({ response, data }) => setState(response.ok && data.available ? "available" : response.ok ? "used" : "unavailable"))
      .catch(() => setState("unavailable"));
  }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const data = new FormData(event.currentTarget);
    const body = {
      fullName: data.get("fullName"),
      username: data.get("username"),
      password: data.get("password"),
      passwordConfirmation: data.get("passwordConfirmation"),
      bootstrapSecret: data.get("bootstrapSecret"),
    };
    try {
      const response = await fetch("/api/admin/bootstrap", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const result = await response.json() as { error?: string; redirectTo?: string; needsLogin?: boolean };
      if (!response.ok) throw new Error(result.error || "راه‌اندازی مدیر انجام نشد.");
      if (result.needsLogin) router.replace("/admin/login");
      else router.replace(result.redirectTo || "/admin");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "راه‌اندازی انجام نشد؛ دوباره تلاش کنید.");
      const response = await fetch("/api/admin/bootstrap", { cache: "no-store" }).catch(() => null);
      if (response?.ok) {
        const result = await response.json() as { available?: boolean };
        setState(result.available ? "available" : "used");
      }
    } finally {
      setBusy(false);
    }
  }

  if (state === "loading") return <div className="admin-empty"><LoaderCircle className="spin" size={17} /> در حال بررسی وضعیت راه‌اندازی ...</div>;
  if (state === "unavailable") return <div className="form-error">راه‌اندازی امن هنوز پیکربندی نشده است. مالک سامانه باید کلید محرمانه و اتصال Supabase را در محیط Production تنظیم کند.</div>;
  if (state === "used") return <div className="admin-notice">راه‌اندازی مدیر قبلاً انجام شده است. اگر مدیر هستید از صفحه‌ی ورود استفاده کنید.<p><Link className="text-link" href="/admin/login">رفتن به ورود مدیر <ArrowUpLeft size={14} /></Link></p></div>;

  return (
    <form className="admin-form" onSubmit={submit}>
      <div className="field"><label htmlFor="fullName">نام کامل مدیر</label><input id="fullName" name="fullName" required minLength={2} maxLength={120} autoComplete="name" /></div>
      <div className="field"><label htmlFor="username">نام کاربری</label><input id="username" name="username" required minLength={3} maxLength={48} pattern="[A-Za-z0-9][A-Za-z0-9._-]{2,47}" autoComplete="username" dir="ltr" /><span className="field-help">فقط حروف لاتین، عدد، نقطه، خط تیره و زیرخط.</span></div>
      <div className="field"><label htmlFor="password">گذرواژه‌ی تازه</label><input id="password" name="password" type="password" required minLength={12} maxLength={128} autoComplete="new-password" dir="ltr" /><span className="field-help">حداقل ۱۲ نویسه؛ از گذرواژه‌ی یکتای قوی استفاده کنید.</span></div>
      <div className="field"><label htmlFor="passwordConfirmation">تکرار گذرواژه</label><input id="passwordConfirmation" name="passwordConfirmation" type="password" required minLength={12} maxLength={128} autoComplete="new-password" dir="ltr" /></div>
      <div className="field"><label htmlFor="bootstrapSecret">کلید یک‌بارمصرف راه‌اندازی</label><input id="bootstrapSecret" name="bootstrapSecret" type="password" required autoComplete="off" dir="ltr" /><span className="field-help">این کلید فقط برای ساخت مدیر اول است و پس از استفاده برای همیشه مصرف می‌شود.</span></div>
      {error ? <p className="form-error" role="alert">{error}</p> : null}
      <button className="button" type="submit" disabled={busy}>{busy ? <LoaderCircle className="spin" aria-hidden="true" /> : <ArrowUpLeft aria-hidden="true" />} ساخت مدیر اولیه</button>
      <p className="admin-auth-footer"><ShieldCheck size={13} aria-hidden="true" /> مسیر راه‌اندازی با محدودسازی تلاش، مقایسه‌ی زمان‌ثابت و قفل اتمیک پایگاه‌داده محافظت می‌شود.</p>
    </form>
  );
}
