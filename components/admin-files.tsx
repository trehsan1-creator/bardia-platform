"use client";

import { useEffect, useState } from "react";
import { ExternalLink, FileImage, LoaderCircle, RefreshCw } from "lucide-react";
import { formatJalaliDate } from "@/lib/format";

type FileRecord = { id: string; original_filename: string; file_size_bytes: number; upload_status: string; processing_status: string; mime_type: string; created_at: string; orders: { order_number: string; status: string } | { order_number: string; status: string }[] | null };

export function AdminFiles() {
  const [files, setFiles] = useState<FileRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  async function load(showSpinner = false) {
    if (showSpinner) setLoading(true);
    try {
      const response = await fetch("/api/admin/files", { cache: "no-store" });
      const data = await response.json() as { files?: FileRecord[]; error?: string };
      if (!response.ok) throw new Error(data.error || "فایل‌ها بارگذاری نشدند.");
      setFiles(data.files ?? []); setError("");
    } catch (caught) { setError(caught instanceof Error ? caught.message : "ارتباط برقرار نشد."); }
    finally { setLoading(false); }
  }
  useEffect(() => { const timer = window.setTimeout(() => { void load(); }, 0); return () => window.clearTimeout(timer); }, []);

  async function preview(id: string) {
    const tab = window.open("about:blank", "_blank", "noopener,noreferrer");
    try {
      const response = await fetch(`/api/admin/files/${id}`, { cache: "no-store" });
      const data = await response.json() as { url?: string; error?: string };
      if (!response.ok || !data.url) throw new Error(data.error || "پیش‌نمایش در دسترس نیست.");
      if (tab) tab.location.href = data.url;
      else setError("مرورگر بازکردن پنجره‌ی پیش‌نمایش را مسدود کرد؛ دوباره کلیک کنید.");
    } catch { tab?.close(); setError("پیوند کوتاه‌عمر فایل ساخته نشد."); }
  }

  if (loading) return <div className="admin-empty"><LoaderCircle className="spin" size={17} /> در حال بارگذاری فهرست فایل‌ها ...</div>;
  return <div>
    <div className="admin-toolbar"><span>فقط فراداده‌ی فایل‌ها؛ اصل تصاویر در فضای خصوصی نگهداری می‌شود.</span><button className="admin-refresh" type="button" onClick={() => load(true)}><RefreshCw size={14} /> تازه‌سازی</button></div>
    {error ? <p className="form-error" role="alert">{error}</p> : null}
    {files.length ? <div className="admin-files-list">{files.map((file) => {
      const order = Array.isArray(file.orders) ? file.orders[0] : file.orders;
      return <article className="admin-file-card" key={file.id}>
        <div className="admin-file-icon"><FileImage aria-hidden="true" /></div>
        <div className="admin-file-info"><strong>{file.original_filename}</strong><span dir="ltr">{order?.order_number ?? "—"} · {(file.file_size_bytes / 1024 / 1024).toFixed(1)} MB · {file.mime_type}</span><small>{file.upload_status === "uploaded" ? "دریافت‌شده" : "در انتظار بارگذاری"} · پردازش: {file.processing_status} · {formatJalaliDate(file.created_at)}</small></div>
        {file.upload_status === "uploaded" ? <button className="admin-icon-button" type="button" onClick={() => preview(file.id)} aria-label="ساخت پیوند امن"><ExternalLink size={16} /></button> : null}
      </article>;
    })}</div> : <div className="admin-empty">هنوز فایلی برای سفارش‌ها بارگذاری نشده است.</div>}
  </div>;
}
