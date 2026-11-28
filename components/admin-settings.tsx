"use client";

import { useState } from "react";
import { KeyRound, LoaderCircle } from "lucide-react";

export function AdminSettings() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    const form = event.currentTarget; const data = new FormData(form);
    try {
      const response = await fetch("/api/admin/change-password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ currentPassword: data.get("currentPassword"), newPassword: data.get("newPassword"), confirmation: data.get("confirmation") }) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "تغییر گذرواژه انجام نشد.");
      form.reset(); setMessage("گذرواژه‌ی مدیر تغییر کرد.");
    } catch (caught) { setError(caught instanceof Error ? caught.message : "تغییر گذرواژه انجام نشد."); }
    finally { setBusy(false); }
  }
  return <div className="admin-settings-grid">
    <form className="admin-card admin-form" onSubmit={submit}>
      <h2><KeyRound size={16} aria-hidden="true" /> تغییر گذرواژه‌ی مدیر</h2>
      <label className="field"><span>گذرواژه‌ی فعلی</span><input name="currentPassword" type="password" required autoComplete="current-password" dir="ltr" /></label>
      <label className="field"><span>گذرواژه‌ی جدید</span><input name="newPassword" type="password" required minLength={12} autoComplete="new-password" dir="ltr" /><small>حداقل ۱۲ نویسه.</small></label>
      <label className="field"><span>تکرار گذرواژه‌ی جدید</span><input name="confirmation" type="password" required minLength={12} autoComplete="new-password" dir="ltr" /></label>
      {error ? <p className="form-error">{error}</p> : null}{message ? <p className="form-message">{message}</p> : null}
      <button className="button button--small" type="submit" disabled={busy}>{busy ? <LoaderCircle className="spin" size={14} /> : <KeyRound size={14} />} به‌روزرسانی گذرواژه</button>
    </form>
    <section className="admin-card"><h2>اطلاعات لابراتوار</h2><div className="settings-fact"><span>تلفن</span><strong dir="ltr">۰۵۱ ۳۸۶۴ ۰۴۳۵</strong></div><div className="settings-fact"><span>نشانی</span><strong>مشهد، بلوار دانش‌آموز، بین ۴ و ۶</strong></div><div className="settings-fact"><span>اینستاگرام</span><strong dir="ltr">@bardia_photolab</strong></div><div className="settings-fact"><span>تلگرام</span><strong dir="ltr">t.me/bardiaphotolab</strong></div><p className="admin-muted">جزئیات فیزیکی، ساعات پاسخ‌گویی و قیمت‌ها باید در هماهنگی مستقیم با لابراتوار تأیید شوند.</p></section>
  </div>;
}
