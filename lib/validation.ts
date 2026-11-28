import { z } from "zod";

export function toLatinDigits(value: string) {
  return value.replace(/[۰-۹٠-٩]/g, (digit) => {
    const code = digit.charCodeAt(0);
    const latin = code >= 0x06f0 && code <= 0x06f9 ? code - 0x06f0 : code - 0x0660;
    return String(latin);
  });
}

export function normalizeIranianPhone(value: string) {
  const digits = toLatinDigits(value).replace(/[^0-9]/g, "");
  if (digits.startsWith("0098") && digits.length === 14 && digits[4] === "9") return `+${digits.slice(2)}`;
  if (digits.startsWith("98") && digits.length === 12 && digits[2] === "9") return `+${digits}`;
  if (digits.startsWith("09") && digits.length === 11) return `+98${digits.slice(1)}`;
  if (digits.length === 10 && digits.startsWith("9")) return `+98${digits}`;
  return "";
}

export const adminOrderPatchSchema = z.object({
  orderId: z.string().uuid(),
  status: z.enum(["received", "files_uploaded", "technical_review", "awaiting_customer_approval", "ready_for_production", "printing", "finishing", "quality_control", "packaging", "shipped", "delivered", "rejected", "cancelled"]).optional(),
  paymentStatus: z.enum(["pending", "awaiting_confirmation", "paid", "failed", "refunded", "manual_review"]).optional(),
  note: z.string().max(500).optional(),
  confirmPrice: z.boolean().optional(),
  totalPriceToman: z.number().int().min(0).max(9_000_000_000_000).optional(),
}).superRefine((value, context) => {
  if (value.confirmPrice && value.totalPriceToman === undefined) context.addIssue({ code: "custom", message: "مبلغ نهایی الزامی است." });
  if (!value.confirmPrice && value.totalPriceToman !== undefined) context.addIssue({ code: "custom", message: "تأیید مبلغ مشخص نشده است." });
  if (!value.confirmPrice && !value.status && !value.paymentStatus && !value.note?.trim()) context.addIssue({ code: "custom", message: "تغییری برای ثبت انتخاب نشده است." });
});

export const orderRequestSchema = z.object({
  customer: z.object({
    fullName: z.string().trim().min(2).max(120),
    phone: z.string().trim().min(8).max(24),
    city: z.string().trim().min(2).max(80).default("مشهد"),
    address: z.string().trim().min(8).max(800),
    postalCode: z.string().trim().max(20).optional().default(""),
  }),
  items: z.array(z.object({
    productSlug: z.string().min(1).max(80),
    quantity: z.number().int().min(1).max(500),
    dimensions: z.string().max(100).optional().default(""),
    material: z.string().max(120).optional().default(""),
    pages: z.string().max(80).optional().default(""),
    finishing: z.string().max(120).optional().default(""),
    note: z.string().max(600).optional().default(""),
  })).min(1).max(12),
});
