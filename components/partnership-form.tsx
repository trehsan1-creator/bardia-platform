"use client";

import { useState } from "react";
import { ArrowUpLeft, LoaderCircle } from "lucide-react";

export function PartnershipForm() {
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSending(true);
    setError("");
    setMessage("");
    const form = event.currentTarget;
    const payload = Object.fromEntries(new FormData(form).entries());
    try {
      const response = await fetch("/api/partnership", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as { error?: string; message?: string };
      if (!response.ok) throw new Error(result.error || "ثبت درخواست انجام نشد.");
      form.reset();
      setMessage(result.message || "درخواست شما ثبت شد. به‌زودی با شما تماس می‌گیریم.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "اتصال برقرار نشد؛ کمی بعد دوباره امتحان کنید.");
    } finally {
      setSending(false);
    }
  }

  return (
    <form className="partner-form" onSubmit={submit}>
      <div className="field">
        <label htmlFor="partner-name">نام شما</label>
        <input id="partner-name" name="name" required minLength={2} maxLength={90} autoComplete="name" placeholder="نام و نام خانوادگی" />
      </div>
      <div className="field">
        <label htmlFor="partner-phone">شماره‌ی تماس</label>
        <input id="partner-phone" name="phone" required inputMode="tel" maxLength={20} autoComplete="tel" placeholder="۰۹۱۲ ..." />
      </div>
      <div className="field">
        <label htmlFor="partner-message">کمی از همکاری مدنظرتان بگویید</label>
        <textarea id="partner-message" name="message" maxLength={1000} placeholder="آتلیه، عکاس یا مجموعه‌ی شما ..." />
      </div>
      <button className="button button--small" type="submit" disabled={sending}>
        {sending ? <LoaderCircle className="spin" aria-hidden="true" /> : <ArrowUpLeft aria-hidden="true" />}
        ثبت درخواست همکاری
      </button>
      {message ? <p className="form-message" role="status">{message}</p> : null}
      {error ? <p className="form-error" role="alert">{error}</p> : null}
    </form>
  );
}
