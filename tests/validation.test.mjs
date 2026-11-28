import test from "node:test";
import assert from "node:assert/strict";
import { adminOrderPatchSchema, normalizeIranianPhone, orderRequestSchema, toLatinDigits } from "../lib/validation.ts";

test("Persian and Arabic-Indic digits normalize to ASCII", () => {
  assert.equal(toLatinDigits("۰۱۲۳۴۵۶۷۸۹ ٠١٢٣٤٥٦٧٨٩"), "0123456789 0123456789");
});

test("Iranian mobile numbers accept common local and international forms", () => {
  for (const phone of ["09123456789", "۰۹۱۲۳۴۵۶۷۸۹", "+989123456789", "00989123456789", "989123456789"]) {
    assert.equal(normalizeIranianPhone(phone), "+989123456789", phone);
  }
  assert.equal(normalizeIranianPhone("1234"), "");
  assert.equal(normalizeIranianPhone("08123456789"), "");
  assert.equal(normalizeIranianPhone("05138640435"), "");
});

test("guest order validation applies Persian city and optional-field defaults", () => {
  const parsed = orderRequestSchema.parse({
    customer: { fullName: "مریم رضایی", phone: "۰۹۱۲۳۴۵۶۷۸۹", address: "مشهد، بلوار دانش‌آموز، پلاک ۱۲" },
    items: [{ productSlug: "photo-prints", quantity: 24 }],
  });
  assert.equal(parsed.customer.city, "مشهد");
  assert.equal(parsed.customer.postalCode, "");
  assert.equal(parsed.items[0].dimensions, "");
});

test("admin quote updates require an explicit confirmation and a bounded nonnegative Toman amount", () => {
  const orderId = "11111111-1111-4111-8111-111111111111";
  assert.equal(adminOrderPatchSchema.safeParse({ orderId, confirmPrice: true, totalPriceToman: 125000 }).success, true);
  assert.equal(adminOrderPatchSchema.safeParse({ orderId, confirmPrice: true, totalPriceToman: 0 }).success, true);
  assert.equal(adminOrderPatchSchema.safeParse({ orderId, confirmPrice: true }).success, false);
  assert.equal(adminOrderPatchSchema.safeParse({ orderId, totalPriceToman: 125000 }).success, false);
  assert.equal(adminOrderPatchSchema.safeParse({ orderId, confirmPrice: true, totalPriceToman: -1 }).success, false);
  assert.equal(adminOrderPatchSchema.safeParse({ orderId, confirmPrice: true, totalPriceToman: 9_000_000_000_001 }).success, false);
  assert.equal(adminOrderPatchSchema.safeParse({ orderId }).success, false);
});

test("guest order validation rejects empty carts and out-of-range quantities", () => {
  const customer = { fullName: "مریم رضایی", phone: "09123456789", city: "مشهد", address: "نشانی معتبر برای آزمون" };
  assert.equal(orderRequestSchema.safeParse({ customer, items: [] }).success, false);
  assert.equal(orderRequestSchema.safeParse({ customer, items: [{ productSlug: "photo-prints", quantity: 0 }] }).success, false);
  assert.equal(orderRequestSchema.safeParse({ customer, items: [{ productSlug: "photo-prints", quantity: 501 }] }).success, false);
  assert.equal(orderRequestSchema.safeParse({ customer: { ...customer, address: "کوتاه" }, items: [{ productSlug: "photo-prints", quantity: 1 }] }).success, false);
});
