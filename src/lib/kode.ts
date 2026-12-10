import { randomInt } from "node:crypto";

/** Tanpa huruf/angka yang mudah tertukar (I/L/1, O/0). 31 karakter, 6 digit = sekitar 887 juta kemungkinan. */
const HURUF = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const PANJANG_KODE = 6;

export function buatKodeCek(): string {
  let s = "";
  for (let i = 0; i < PANJANG_KODE; i++) s += HURUF[randomInt(HURUF.length)];
  return s;
}

/** Ketikan siswa -> bentuk baku: huruf besar, tanpa spasi/tanda hubung. O dibaca 0? Tidak: O dan 0 tidak dipakai. */
export function rapikanKode(input: string): string {
  return input.toUpperCase().replace(/[\s\-_.]/g, "");
}

export const kodeValid = (kode: string) => kode.length === PANJANG_KODE && [...kode].every((c) => HURUF.includes(c));
