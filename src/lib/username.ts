import { z } from "zod";

/** A login name for accounts a teacher creates by hand (see the Better Auth `username` plugin config in src/lib/auth.ts). */
export const usernameField = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Username 3-24 karakter (huruf kecil, angka, garis bawah)")
  .max(24, "Username 3-24 karakter (huruf kecil, angka, garis bawah)")
  .regex(/^[a-z0-9_]+$/, "Username hanya boleh huruf kecil, angka, dan garis bawah");
