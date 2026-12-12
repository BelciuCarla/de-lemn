/**
 * Public tracking codes such as "DL-7K3M9Q".
 *
 * They are random, not sequential: with DL-1001, DL-1002… anyone could guess other people's
 * codes and look at their orders. 6 characters from a 31-letter alphabet give ~887 million
 * combinations. Letters that are easy to confuse (0/O, 1/I/L) are left out, so codes are easy
 * to read over the phone.
 */
import { randomInt } from "node:crypto";

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function generateOrderCode(length = 6): string {
  let s = "";
  for (let i = 0; i < length; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return `DL-${s}`;
}

export const ORDER_CODE_PATTERN = /^DL-[A-HJKMNP-Z2-9]{6}$/;
