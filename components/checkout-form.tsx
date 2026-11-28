"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpLeft, Check, FileImage, LoaderCircle, LockKeyhole, RefreshCw, Trash2, UploadCloud } from "lucide-react";
import { CART_KEY, useOrderDraft } from "@/lib/order-draft";

const MAX_FILE_SIZE = 25 * 1024 * 1024;
const MIME_BY_EXTENSION: Record<string, string> = {
  jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", avif: "image/avif", heic: "image/heic",
};

type UploadState = { name: string; progress: number; status: "waiting" | "uploading" | "done" | "error"; error?: string };
type OrderResponse = { orderId: string; orderNumber: string; error?: string };

function safeFileType(file: File) {
  if (["image/jpeg", "image/png", "image/webp", "image/avif", "image/heic"].includes(file.type)) return file.type;
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  return MIME_BY_EXTENSION[extension] ?? "";
}

function uploadBinary(signedUrl: string, file: File, contentType: string, onProgress: (progress: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", signedUrl, true);
    xhr.setRequestHeader("x-upsert", "false");
    xhr.setRequestHeader("cache-control", "max-age=3600");
    xhr.setRequestHeader("content-type", contentType);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onerror = () => reject(new Error("اتصال هنگام بارگذاری قطع شد."));
    xhr.onabort = () => reject(new Error("بارگذاری لغو شد."));
    xhr.onload = () => xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error("بارگذاری فایل انجام نشد؛ دوباره تلاش کنید."));
    xhr.send(file);
  });
}

export function CheckoutForm() {
  const inputRef = useRef<HTMLInputElement>(null);
  const items = useOrderDraft();
  const [files, setFiles] = useState<File[]>([]);
  const [uploadStates, setUploadStates] = useState<UploadState[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState<{ id: string; number: string } | null>(null);


  function updateUpload(index: number, update: Partial<UploadState>) {
    setUploadStates((states) => states.map((state, current) => current === index ? { ...state, ...update } : state));
  }

  function chooseFiles(selection: FileList | null) {
    if (!selection) return;
    const accepted: File[] = [];
    const errors: string[] = [];
    for (const file of Array.from(selection)) {
      if (!safeFileType(file)) errors.push(`${file.name}: فرمت پشتیبانی نمی‌شود.`);
      else if (file.size > MAX_FILE_SIZE) errors.push(`${file.name}: هر فایل باید حداکثر ۲۵ مگابایت باشد.`);
      else if (file.size === 0) errors.push(`${file.name}: فایل خالی است.`);
      else accepted.push(file);
    }
    if (files.length + accepted.length > 20) errors.push("در هر سفارش حداکثر ۲۰ فایل انتخاب کنید.");
    else {
      setFiles((current) => [...current, ...accepted]);
      setUploadStates((current) => [...current, ...accepted.map((file) => ({ name: file.name, progress: 0, status: "waiting" as const }))]);
    }
    if (errors.length) setError(errors.join(" "));
    else setError("");
    if (inputRef.current) inputRef.current.value = "";
  }

  function removeFile(index: number) {
    if (busy) return;
    setFiles((current) => current.filter((_, currentIndex) => currentIndex !== index));
    setUploadStates((current) => current.filter((_, currentIndex) => currentIndex !== index));
  }

  async function uploadOne(orderId: string, file: File, index: number) {
    const contentType = safeFileType(file);
    let fileId = "";
    updateUpload(index, { status: "uploading", progress: 0, error: undefined });
    try {
      const authResponse = await fetch(`/api/orders/${orderId}/upload`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename: file.name, contentType, size: file.size }),
      });
      const authData = await authResponse.json() as { fileId?: string; signedUrl?: string; error?: string };
      if (!authResponse.ok || !authData.fileId || !authData.signedUrl) throw new Error(authData.error || "ساخت پیوند امن بارگذاری ممکن نشد.");
      fileId = authData.fileId;

      await uploadBinary(authData.signedUrl, file, contentType, (progress) => updateUpload(index, { progress }));
      const completed = await fetch(`/api/orders/${orderId}/upload/complete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileId }),
      });
      const completeData = await completed.json() as { error?: string };
      if (!completed.ok) throw new Error(completeData.error || "نتیجه‌ی بارگذاری تأیید نشد.");
      updateUpload(index, { status: "done", progress: 100 });
    } catch (caught) {
      if (fileId) {
        await fetch(`/api/orders/${orderId}/upload/fail`, {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fileId }),
        }).catch(() => undefined);
      }
      throw caught;
    }
  }

  async function retryFile(index: number) {
    if (!success || busy) return;
    setBusy(true);
    try {
      await uploadOne(success.id, files[index], index);
    } catch (caught) {
      updateUpload(index, { status: "error", error: caught instanceof Error ? caught.message : "بارگذاری انجام نشد." });
    } finally {
      setBusy(false);
    }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!items.length) {
      setError("ابتدا یک محصول به درخواست خود اضافه کنید.");
      return;
    }
    const form = event.currentTarget;
    const formData = new FormData(form);
    const payload = {
      customer: {
        fullName: String(formData.get("fullName") || ""),
        phone: String(formData.get("phone") || ""),
        city: String(formData.get("city") || "مشهد"),
        address: String(formData.get("address") || ""),
        postalCode: String(formData.get("postalCode") || ""),
      },
      items: items.map(({ productSlug, quantity, dimensions, material, pages, finishing, note }) => ({ productSlug, quantity, dimensions, material, pages, finishing, note })),
    };
    setError("");
    setBusy(true);
    try {
      const response = await fetch("/api/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const result = await response.json() as OrderResponse;
      if (!response.ok || !result.orderId || !result.orderNumber) throw new Error(result.error || "ثبت سفارش انجام نشد.");
      setSuccess({ id: result.orderId, number: result.orderNumber });
      const previous = JSON.parse(window.localStorage.getItem("bardia-order-ids") || "[]") as string[];
      window.localStorage.setItem("bardia-order-ids", JSON.stringify([...new Set([result.orderId, ...previous])].slice(0, 10)));
      window.sessionStorage.removeItem(CART_KEY);

      for (let index = 0; index < files.length; index += 1) {
        try { await uploadOne(result.orderId, files[index], index); }
        catch (caught) {
          updateUpload(index, { status: "error", error: caught instanceof Error ? caught.message : "بارگذاری انجام نشد." });
        }
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "ارتباط برقرار نشد؛ دوباره تلاش کنید.");
    } finally {
      setBusy(false);
    }
  }

  if (success) {
    return (
      <div className="panel order-success" role="status">
        <div className="empty-state-icon"><Check aria-hidden="true" /></div>
        <h2>درخواستت ثبت شد.</h2>
        <p>شماره‌ی پیگیری: <strong dir="ltr">{success.number}</strong></p>
        <p>قیمت نهایی هنوز مشخص نشده؛ تیم بردیا پیش از پرداخت با شما هماهنگ می‌کند. می‌توانید این صفحه را باز نگه دارید تا بارگذاری فایل‌ها کامل شود.</p>
        {files.map((file, index) => (
          <div className="upload-file-row" key={`${file.name}-${index}`}>
            <FileImage aria-hidden="true" />
            <span className="upload-file-name">{file.name}</span>
            <span className="upload-progress-text">{uploadStates[index]?.status === "done" ? "بارگذاری شد" : uploadStates[index]?.status === "uploading" ? `${uploadStates[index].progress}٪` : uploadStates[index]?.status === "error" ? "خطا" : "در انتظار"}</span>
            {uploadStates[index]?.status === "error" ? <button type="button" className="retry-button" onClick={() => retryFile(index)} disabled={busy} aria-label="تلاش دوباره"><RefreshCw size={14} /></button> : null}
          </div>
        ))}
        <div className="checkout-success-actions"><Link className="button button--small" href="/orders">دیدن سفارش‌ها <ArrowUpLeft aria-hidden="true" /></Link><Link className="text-link" href="/">بازگشت به خانه</Link></div>
      </div>
    );
  }

  return (
    <form className="checkout-layout" onSubmit={submit}>
      <div>
        <section className="panel">
          <h2>اطلاعات تماس و تحویل</h2>
          <div className="checkout-fields">
            <div className="form-row">
              <div className="field"><label htmlFor="fullName">نام و نام خانوادگی</label><input id="fullName" name="fullName" required minLength={2} maxLength={120} autoComplete="name" /></div>
              <div className="field"><label htmlFor="phone">شماره‌ی موبایل</label><input id="phone" name="phone" required inputMode="tel" maxLength={24} autoComplete="tel" placeholder="۰۹۱۲ ..." /></div>
            </div>
            <div className="form-row">
              <div className="field"><label htmlFor="city">شهر</label><input id="city" name="city" required minLength={2} maxLength={80} defaultValue="مشهد" autoComplete="address-level2" /></div>
              <div className="field"><label htmlFor="postalCode">کد پستی (اختیاری)</label><input id="postalCode" name="postalCode" maxLength={20} inputMode="numeric" autoComplete="postal-code" /></div>
            </div>
            <div className="field"><label htmlFor="address">نشانی کامل</label><textarea id="address" name="address" required minLength={8} maxLength={800} autoComplete="street-address" placeholder="خیابان، کوچه، پلاک و واحد" /></div>
          </div>
        </section>

        <section className="panel">
          <h2>عکس‌هایت را اضافه کن</h2>
          <div className="upload-box">
            <label htmlFor="photo-files" className="upload-label"><UploadCloud aria-hidden="true" /><span>انتخاب عکس از دستگاه</span></label>
            <input ref={inputRef} id="photo-files" type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/heic,.jpg,.jpeg,.png,.webp,.avif,.heic" multiple onChange={(event) => chooseFiles(event.target.files)} />
            <p className="upload-hint">فقط فایل‌های عکس · حداکثر ۲۵ مگابایت برای هر فایل · فایل‌ها در فضای خصوصی نگهداری می‌شوند و برای دیگران قابل مشاهده نیستند.</p>
          </div>
          {files.length ? <div className="upload-list">{files.map((file, index) => (
            <div className="upload-file-row" key={`${file.name}-${index}`}>
              <FileImage aria-hidden="true" /><span className="upload-file-name">{file.name}</span><span>{(file.size / (1024 * 1024)).toFixed(1)} MB</span>
              <button className="remove-file" type="button" onClick={() => removeFile(index)} disabled={busy} aria-label={`حذف ${file.name}`}><Trash2 size={14} /></button>
            </div>
          ))}</div> : null}
        </section>
        <p className="checkout-consent"><LockKeyhole size={13} aria-hidden="true" /> ثبت درخواست به معنی پرداخت یا تأیید نهایی سفارش نیست. عکس‌های اصلی فقط برای بررسی همین سفارش استفاده می‌شوند.</p>
        {error ? <p className="form-error" role="alert">{error}</p> : null}
        <button className="button" type="submit" disabled={busy || !items.length}>
          {busy ? <LoaderCircle className="spin" aria-hidden="true" /> : <ArrowUpLeft aria-hidden="true" />}
          {busy ? "در حال ثبت درخواست ..." : "ثبت درخواست · بدون پرداخت"}
        </button>
      </div>

      <aside>
        <section className="panel">
          <h2>خلاصه‌ی درخواست</h2>
          {items.length ? items.map((item) => <div className="order-summary-item" key={item.id}><span>{item.productName} × {item.quantity.toLocaleString("fa-IR")}</span><strong>در انتظار اعلام قیمت</strong></div>) : <div className="admin-empty">سبد شما خالی است. ابتدا یک محصول را انتخاب کنید.</div>}
          <div className="order-price-note">قیمت واقعی و هزینه‌ی ارسال در این مرحله نمایش داده نمی‌شود؛ پس از بررسی مشخصات با شما هماهنگ می‌شود.</div>
          {!items.length ? <Link className="button button--small" style={{ marginTop: 14 }} href="/products">انتخاب محصول <ArrowUpLeft aria-hidden="true" /></Link> : null}
        </section>
        <section className="panel checkout-assurance"><h2>بعد از ثبت چه می‌شود؟</h2><p>تیم لابراتوار فایل‌ها و ترجیحات را بررسی می‌کند؛ سپس امکان تولید، قیمت و روش ادامه‌ی سفارش را به شما اعلام می‌کند. پرداخت تا تأیید شما انجام نمی‌شود.</p></section>
      </aside>
    </form>
  );
}
