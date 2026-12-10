import type { ZodError } from "zod";
import { formValues, type ActionResult } from "./action-result";

/** Ubah galat Zod menjadi hasil aksi (pesan per kolom + pesan pertama sebagai pesan umum). */
export function zodError(err: ZodError, fd?: FormData): ActionResult<never> {
  const fieldErrors: Record<string, string> = {};
  for (const isu of err.issues) {
    const k = isu.path.join(".") || "_";
    fieldErrors[k] ??= isu.message;
  }
  return { ok: false, error: err.issues[0]?.message ?? "Data tidak valid", fieldErrors, values: formValues(fd) };
}
