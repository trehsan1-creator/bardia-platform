const persianNumber = new Intl.NumberFormat("fa-IR");
const jalaliDate = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  dateStyle: "medium",
  timeZone: "Asia/Tehran",
});

export function formatPersianNumber(value: number) {
  return persianNumber.format(value);
}

export function formatJalaliDate(value: string | Date) {
  return jalaliDate.format(typeof value === "string" ? new Date(value) : value);
}

export function formatToman(value: number | null | undefined) {
  if (value === null || value === undefined) return "پس از تأیید اعلام می‌شود";
  return `${persianNumber.format(value)} تومان`;
}
