import { createClient } from "npm:@supabase/supabase-js@2";

type Json = Record<string, unknown>;
const corsHeaders = {
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-bardia-internal-key",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
};
const mimeExtensions: Record<string, string> = {
  "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif", "image/heic": "heic",
};
const productNames: Record<string, string> = {
  "photo-prints": "چاپ عکس",
  "photo-boards": "تخته‌شاسی",
  "photo-albums": "آلبوم عکس",
};

function json(body: Json, status = 200, origin = "") {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, ...(origin ? { "Access-Control-Allow-Origin": origin, Vary: "Origin" } : {}), "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}
function text(value: unknown, max = 1000) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}
function safeOrigin(origin: string) {
  if (!origin) return false;
  const configured = (Deno.env.get("BARDIA_ALLOWED_ORIGINS") ?? "http://localhost:3000").split(",").map((item) => item.trim()).filter(Boolean);
  if (configured.includes(origin)) return true;
  return /^https:\/\/(?:bardia-platform(?:-[a-z0-9-]+)?\.vercel\.app|[0-9]+-[a-z0-9-]+\.e2b\.app)$/i.test(origin);
}
async function sha256(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}
function randomToken(bytes = 32) {
  const value = new Uint8Array(bytes);
  crypto.getRandomValues(value);
  return btoa(String.fromCharCode(...value)).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}
async function isLimited(service: ReturnType<typeof createClient>, key: string, limit: number, windowSeconds: number) {
  const { data, error } = await service.rpc("consume_rate_limit", {
    p_key_hash: await sha256(key), p_limit: limit, p_window_seconds: windowSeconds,
  });
  return error ? null : data === true;
}
function normalizePhone(value: string) {
  const digits = value.replace(/[۰-۹٠-٩]/g, (digit) => {
    const code = digit.charCodeAt(0);
    return String(code >= 0x06f0 && code <= 0x06f9 ? code - 0x06f0 : code - 0x0660);
  }).replace(/[^0-9]/g, "");
  if (digits.startsWith("0098") && digits.length === 14 && digits[4] === "9") return `+${digits.slice(2)}`;
  if (digits.startsWith("98") && digits.length === 12 && digits[2] === "9") return `+${digits}`;
  if (digits.startsWith("09") && digits.length === 11) return `+98${digits.slice(1)}`;
  if (digits.length === 10 && digits.startsWith("9")) return `+98${digits}`;
  return "";
}
function orderEmail(username: string) {
  return `bardia-admin-${username}@example.com`;
}
async function sameSecret(candidate: string, expected: string) {
  const a = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(candidate)));
  const b = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(expected)));
  let diff = 0;
  for (let index = 0; index < a.length; index += 1) diff |= a[index] ^ b[index];
  return diff === 0;
}

const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? Deno.env.get("SUPABASE_SECRET_KEY") ?? "";
const publicKey = Deno.env.get("BARDIA_SUPABASE_PUBLISHABLE_KEY") ?? "";
const service = supabaseUrl && serviceKey ? createClient(supabaseUrl, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } }) : null;

Deno.serve(async (request) => {
  const origin = request.headers.get("origin") ?? "";
  if (request.method === "OPTIONS") {
    if (!safeOrigin(origin)) return new Response(null, { status: 403 });
    return new Response("ok", { headers: { ...corsHeaders, "Access-Control-Allow-Origin": origin, Vary: "Origin" } });
  }
  if (request.method !== "POST") return json({ error: "Method not allowed." }, 405, safeOrigin(origin) ? origin : "");
  if (origin && !safeOrigin(origin)) return json({ error: "Origin not allowed." }, 403);
  if (!service) return json({ error: "Server function is not configured." }, 503, safeOrigin(origin) ? origin : "");

  let body: Json;
  try { body = await request.json() as Json; } catch { return json({ error: "Invalid request." }, 400, origin); }
  const internalSecret = request.headers.get("x-bardia-internal-key") ?? "";
  const expectedInternalSecret = Deno.env.get("BARDIA_ADMIN_BOOTSTRAP_SECRET") ?? "";
  if (!expectedInternalSecret || !(await sameSecret(internalSecret, expectedInternalSecret))) return json({ error: "Unauthorized." }, 401, origin);
  const action = text(body.action, 50);

  if (action === "bootstrap-state") {
    const { data: state, error } = await service.from("admin_bootstrap_state").select("consumed_at").eq("id", 1).maybeSingle();
    if (error) return json({ error: "Bootstrap state is unavailable." }, 503, origin);
    const { count, error: countError } = await service.from("admin_users").select("id", { count: "exact", head: true });
    if (countError) return json({ error: "Bootstrap state is unavailable." }, 503, origin);
    return json({ available: !state?.consumed_at && (count ?? 0) === 0 }, 200, origin);
  }

  if (action === "admin-bootstrap") {
    const expected = Deno.env.get("BARDIA_ADMIN_BOOTSTRAP_SECRET") ?? "";
    const provided = text(body.bootstrapSecret, 512);
    if (!expected || !(await sameSecret(provided, expected))) return json({ error: "اطلاعات راه‌اندازی معتبر نیست." }, 403, origin);
    const limit = await isLimited(service, `bootstrap:${text(body.requestKey, 100) || "unknown"}`, 6, 900);
    if (limit === null) return json({ error: "سرویس محدودسازی درخواست در دسترس نیست." }, 503, origin);
    if (limit) return json({ error: "تلاش‌های زیادی انجام شده؛ کمی بعد دوباره امتحان کنید." }, 429, origin);

    const fullName = text(body.fullName, 120);
    const username = text(body.username, 48).toLowerCase();
    const password = typeof body.password === "string" ? body.password : "";
    if (fullName.length < 2 || !/^[a-z0-9][a-z0-9._-]{2,47}$/.test(username) || password.length < 12 || password.length > 128 || password !== body.passwordConfirmation) {
      return json({ error: "نام، نام کاربری یا گذرواژه با شرایط لازم مطابقت ندارد." }, 400, origin);
    }
    const { data: current, error: stateError } = await service.from("admin_bootstrap_state").select("consumed_at").eq("id", 1).maybeSingle();
    const { count: adminCount, error: adminError } = await service.from("admin_users").select("id", { count: "exact", head: true });
    if (stateError || adminError) return json({ error: "وضعیت راه‌اندازی در دسترس نیست." }, 503, origin);
    if (current?.consumed_at || (adminCount ?? 0) > 0) return json({ error: "راه‌اندازی مدیر قبلاً انجام شده است." }, 410, origin);

    const email = orderEmail(username);
    const { data: created, error: createError } = await service.auth.admin.createUser({
      email, password, email_confirm: true,
      user_metadata: { full_name: fullName },
      app_metadata: { role: "owner" },
    });
    if (createError || !created.user) return json({ error: "ساخت حساب مدیر انجام نشد. نام کاربری را بررسی کنید." }, 409, origin);

    const { data: consumed, error: consumeError } = await service.rpc("consume_admin_bootstrap", {
      p_auth_user_id: created.user.id, p_username: username, p_full_name: fullName,
    });
    if (consumeError || consumed !== true) {
      await service.auth.admin.deleteUser(created.user.id);
      return json({ error: consumeError ? "ثبت امن مدیر انجام نشد." : "راه‌اندازی مدیر قبلاً مصرف شده است." }, consumeError ? 500 : 409, origin);
    }

    if (!publicKey) return json({ created: true, needsLogin: true, message: "حساب مدیر ساخته شد؛ حالا با نام کاربری و گذرواژه وارد شوید." }, 201, origin);
    const authClient = createClient(supabaseUrl, publicKey, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data: signedIn, error: loginError } = await authClient.auth.signInWithPassword({ email, password });
    if (loginError || !signedIn.session) return json({ created: true, needsLogin: true, message: "حساب ساخته شد؛ اکنون از صفحه‌ی ورود استفاده کنید." }, 201, origin);
    return json({ created: true, session: { access_token: signedIn.session.access_token, refresh_token: signedIn.session.refresh_token }, redirectTo: "/admin" }, 201, origin);
  }

  if (action === "create-order") {
    const order = body.order as Json | undefined;
    const customer = order?.customer as Json | undefined;
    const items = Array.isArray(order?.items) ? order.items as Json[] : [];
    const requestKey = text(body.requestKey, 120) || "unknown";
    const limited = await isLimited(service, `order:${requestKey}`, 12, 600);
    if (limited === null) return json({ error: "سرویس ثبت سفارش موقتاً در دسترس نیست." }, 503, origin);
    if (limited) return json({ error: "درخواست‌های زیادی ثبت شده؛ کمی بعد دوباره تلاش کنید." }, 429, origin);
    if (!customer || items.length < 1 || items.length > 12) return json({ error: "اطلاعات سفارش کامل نیست." }, 400, origin);
    const fullName = text(customer.fullName, 120);
    const phone = text(customer.phone, 24);
    const normalizedPhone = normalizePhone(phone);
    const city = text(customer.city, 80) || "مشهد";
    const address = text(customer.address, 800);
    const postalCode = text(customer.postalCode, 20);
    if (fullName.length < 2 || !normalizedPhone || city.length < 2 || address.length < 8) return json({ error: "نام، شماره‌ی تماس یا نشانی معتبر نیست." }, 400, origin);
    const normalizedItems = [];
    for (const item of items) {
      const slug = text(item.productSlug, 80);
      const productName = productNames[slug];
      const quantity = Number(item.quantity);
      if (!productName || !Number.isInteger(quantity) || quantity < 1 || quantity > 500) return json({ error: "یکی از محصولات یا تعداد آن معتبر نیست." }, 400, origin);
      normalizedItems.push({
        product_slug: slug,
        product_name: productName,
        quantity,
        configuration: {
          dimensions: text(item.dimensions, 100), material: text(item.material, 120), pages: text(item.pages, 80),
          finishing: text(item.finishing, 120), note: text(item.note, 600),
        },
      });
    }
    const accessToken = randomToken();
    const datePart = new Date().toISOString().slice(0, 10).replaceAll("-", "");
    const orderNumber = `BRD-${datePart}-${randomToken(4).slice(0, 6).toUpperCase()}`;
    const { data, error } = await service.rpc("create_guest_order", {
      p_order_number: orderNumber,
      p_customer_name: fullName,
      p_phone: phone,
      p_normalized_phone: normalizedPhone,
      p_delivery_city: city,
      p_delivery_address: address,
      p_postal_code: postalCode,
      p_guest_token_hash: await sha256(accessToken),
      p_items: normalizedItems,
    });
    const row = Array.isArray(data) ? data[0] as Json | undefined : undefined;
    if (error || !row?.order_id) return json({ error: "ثبت سفارش انجام نشد؛ کمی بعد دوباره تلاش کنید." }, 500, origin);
    return json({ orderId: row.order_id, orderNumber: row.order_number, accessToken }, 201, origin);
  }

  if (action === "authorize-upload") {
    const orderId = text(body.orderId, 64);
    const accessToken = text(body.accessToken, 160);
    const file = body.file as Json | undefined;
    const filename = text(file?.filename, 180).replace(/[\\/\u0000-\u001f]/g, "_");
    const contentType = text(file?.contentType, 40);
    const size = Number(file?.size);
    const extension = mimeExtensions[contentType];
    if (!/^[0-9a-f-]{36}$/i.test(orderId) || !accessToken || !extension || !Number.isInteger(size) || size < 1 || size > 25 * 1024 * 1024 || !filename) {
      return json({ error: "فرمت یا اندازه‌ی فایل پشتیبانی نمی‌شود. حداکثر اندازه ۲۵ مگابایت است." }, 400, origin);
    }
    const { data: order, error } = await service.from("orders").select("id,guest_token_hash,status").eq("id", orderId).maybeSingle();
    if (error || !order || order.guest_token_hash !== await sha256(accessToken)) return json({ error: "دسترسی این سفارش تأیید نشد." }, 403, origin);
    if (["delivered", "cancelled", "rejected"].includes(order.status)) return json({ error: "بارگذاری برای این سفارش بسته شده است." }, 409, origin);
    const limited = await isLimited(service, `upload:${orderId}`, 60, 600);
    if (limited === null) return json({ error: "سرویس بارگذاری در دسترس نیست." }, 503, origin);
    if (limited) return json({ error: "تعداد فایل‌های درخواستی زیاد است." }, 429, origin);
    const objectPath = `${orderId}/${crypto.randomUUID()}.${extension}`;
    const { data: fileRow, error: insertError } = await service.from("order_files").insert({
      order_id: orderId, storage_bucket: "customer-originals", storage_path: objectPath,
      original_filename: filename, mime_type: contentType, file_size_bytes: size, upload_status: "authorized",
    }).select("id").single();
    if (insertError || !fileRow) return json({ error: "ثبت فایل انجام نشد." }, 500, origin);
    const { data: signed, error: signError } = await service.storage.from("customer-originals").createSignedUploadUrl(objectPath, { upsert: false });
    if (signError || !signed) {
      await service.from("order_files").delete().eq("id", fileRow.id);
      return json({ error: "ساخت پیوند امن بارگذاری ناموفق بود." }, 500, origin);
    }
    await service.from("order_files").update({ upload_status: "uploading" }).eq("id", fileRow.id);
    return json({ fileId: fileRow.id, path: signed.path, signedUrl: signed.signedUrl }, 200, origin);
  }

  if (action === "upload-failed") {
    const orderId = text(body.orderId, 64);
    const accessToken = text(body.accessToken, 160);
    const fileId = text(body.fileId, 64);
    if (!/^[0-9a-f-]{36}$/i.test(orderId) || !/^[0-9a-f-]{36}$/i.test(fileId) || !accessToken) return json({ error: "شناسه‌ی فایل معتبر نیست." }, 400, origin);
    const { data: order } = await service.from("orders").select("id,guest_token_hash").eq("id", orderId).maybeSingle();
    if (!order || order.guest_token_hash !== await sha256(accessToken)) return json({ error: "دسترسی این سفارش تأیید نشد." }, 403, origin);
    const { error } = await service.from("order_files").update({ upload_status: "failed" }).eq("id", fileId).eq("order_id", orderId).neq("upload_status", "uploaded");
    if (error) return json({ error: "ثبت خطای بارگذاری انجام نشد." }, 500, origin);
    return json({ ok: true }, 200, origin);
  }

  if (action === "complete-upload") {
    const orderId = text(body.orderId, 64);
    const accessToken = text(body.accessToken, 160);
    const fileId = text(body.fileId, 64);
    if (!/^[0-9a-f-]{36}$/i.test(orderId) || !/^[0-9a-f-]{36}$/i.test(fileId) || !accessToken) return json({ error: "شناسه‌ی فایل معتبر نیست." }, 400, origin);
    const { data: order } = await service.from("orders").select("id,guest_token_hash").eq("id", orderId).maybeSingle();
    if (!order || order.guest_token_hash !== await sha256(accessToken)) return json({ error: "دسترسی این سفارش تأیید نشد." }, 403, origin);
    const { data: file } = await service.from("order_files").select("id,storage_path,storage_bucket").eq("id", fileId).eq("order_id", orderId).maybeSingle();
    if (!file) return json({ error: "فایل در این سفارش پیدا نشد." }, 404, origin);
    const parts = file.storage_path.split("/");
    const { data: objects } = await service.storage.from(file.storage_bucket).list(parts[0], { search: parts[1], limit: 20 });
    if (!objects?.some((object) => object.name === parts[1])) return json({ error: "فایل هنوز در فضای امن دریافت نشده است." }, 409, origin);
    const { error: updateError } = await service.from("order_files").update({ upload_status: "uploaded", uploaded_at: new Date().toISOString() }).eq("id", fileId);
    if (updateError) return json({ error: "تأیید دریافت فایل انجام نشد." }, 500, origin);
    const { data: pending } = await service.from("order_files").select("id").eq("order_id", orderId).neq("upload_status", "uploaded");
    if (!pending?.length) {
      const { error: orderError } = await service.from("orders").update({ status: "files_uploaded", updated_at: new Date().toISOString() }).eq("id", orderId);
      if (!orderError) await service.from("production_events").insert({ order_id: orderId, status: "files_uploaded", note: "فایل‌های ثبت‌شده برای بررسی فنی آماده‌اند." });
    }
    return json({ ok: true }, 200, origin);
  }

  if (action === "orders-mine") {
    const orders = Array.isArray(body.orders) ? body.orders as Json[] : [];
    if (orders.length > 10) return json({ orders: [] }, 400, origin);
    const output: Json[] = [];
    for (const item of orders) {
      const id = text(item.id, 64);
      const token = text(item.accessToken, 160);
      if (!/^[0-9a-f-]{36}$/i.test(id) || !token) continue;
      const { data: order } = await service.from("orders").select("id,order_number,status,payment_status,total_price_toman,price_confirmed,created_at,order_items(product_name,quantity)").eq("id", id).eq("guest_token_hash", await sha256(token)).maybeSingle();
      if (!order) continue;
      output.push({ id: order.id, orderNumber: order.order_number, status: order.status, paymentStatus: order.payment_status, totalPriceToman: order.price_confirmed ? order.total_price_toman : null, createdAt: order.created_at, items: order.order_items });
    }
    return json({ orders: output }, 200, origin);
  }

  if (action === "partnership") {
    const requestKey = text(body.requestKey, 120) || "unknown";
    const limited = await isLimited(service, `partnership:${requestKey}`, 5, 3600);
    if (limited === null) return json({ error: "فرم همکاری موقتاً در دسترس نیست." }, 503, origin);
    if (limited) return json({ error: "درخواست‌های زیادی ارسال شده؛ کمی بعد دوباره تلاش کنید." }, 429, origin);
    const name = text(body.name, 90);
    const phone = text(body.phone, 20);
    const message = text(body.message, 1000);
    if (name.length < 2 || phone.length < 8) return json({ error: "نام یا شماره‌ی تماس را بررسی کنید." }, 400, origin);
    const { error } = await service.from("partnership_inquiries").insert({ name, phone, message });
    if (error) return json({ error: "ثبت درخواست انجام نشد؛ دوباره تلاش کنید." }, 500, origin);
    return json({ message: "درخواست شما ثبت شد. در اولین فرصت با شما تماس می‌گیریم." }, 201, origin);
  }

  return json({ error: "عملیات شناخته‌شده نیست." }, 404, origin);
});
