/** A valid email, or a phone number with at least 9 digits. */
export function isValidContact(value: string): boolean {
  const v = value.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || v.replace(/\D/g, "").length >= 9;
}

/** A positive whole number that fits in PostgreSQL's integer type. */
export function isValidQuantity(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 2147483647;
}

/** Today's date in the visitor's time zone, as YYYY-MM-DD (never toISOString, which is UTC). */
export function todayLocal(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
