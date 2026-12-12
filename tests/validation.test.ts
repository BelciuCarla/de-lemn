import { describe, expect, it } from "vitest";
import { isValidContact, todayLocal } from "@/lib/validation";

describe("isValidContact", () => {
  it("accepts an email", () => expect(isValidContact("ana@exemplu.ro")).toBe(true));
  it("accepts a phone number with at least 9 digits", () => expect(isValidContact("0744 123 456")).toBe(true));
  it("rejects random text", () => expect(isValidContact("abc")).toBe(false));
  it("rejects a too-short number", () => expect(isValidContact("0744 12")).toBe(false));
});

describe("todayLocal", () => {
  it("formats a local date as YYYY-MM-DD", () => expect(todayLocal(new Date(2026, 11, 5))).toBe("2026-12-05"));
});
