"use server";

import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { APIError } from "better-auth/api";
import { z } from "zod";
import { db, schema } from "@/db";
import { zodError } from "@/lib/action-result-server";
import { fail, succeed, type ActionResult } from "@/lib/action-result";
import { auth, signupContext } from "@/lib/auth";
import { requireAdmin } from "@/lib/session";
import { usernameField } from "@/lib/username";

const guruSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(100),
  email: z.email("Email tidak valid").trim().toLowerCase(),
  username: z.union([z.literal(""), usernameField]).transform((s) => s || undefined),
  password: z.string().min(8, "Kata sandi minimal 8 karakter").max(128),
  peran: z.enum(["guru", "petugas"]),
});

/**
 * Admin menambah akun guru lain, atau petugas input (hanya mengusulkan setoran, perlu persetujuan guru).
 * Akun baru bisa langsung masuk dan mengganti kata sandinya.
 */
export async function tambahGuru(_: ActionResult, fd: FormData): Promise<ActionResult> {
  await requireAdmin();
  const p = guruSchema.safeParse({ peran: "guru", ...Object.fromEntries(fd) });
  if (!p.success) return zodError(p.error, fd);
  const v = p.data;
  try {
    await signupContext.run({ via: "admin", petugas: v.peran === "petugas" }, () =>
      auth.api.createUser({ body: { name: v.name, email: v.email, password: v.password, data: { emailVerified: true, ...(v.username ? { username: v.username } : {}) } } }),
    );
  } catch (e) {
    const m = e instanceof APIError ? String(e.body?.message ?? e.message) : "";
    if (/exist|already|taken|unique/i.test(m)) return fail("Email atau username sudah dipakai.", fd);
    console.error("[tambahGuru]", e);
    return fail("Akun guru tidak bisa dibuat.", fd);
  }
  revalidatePath("/guru/pengaturan");
  return succeed(v.peran === "petugas" ? `Akun petugas ${v.name} dibuat.` : `Akun guru ${v.name} dibuat.`);
}

/** Menonaktifkan/mengaktifkan guru lain (bukan diri sendiri). Akun nonaktif tidak bisa masuk; datanya tetap. */
export async function aturAktifGuru(fd: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = z.string().min(1).parse(fd.get("id"));
  const aktif = fd.get("aktif") === "1";
  await db.update(schema.user).set({ banned: !aktif }).where(and(eq(schema.user.id, id), ne(schema.user.id, admin.id)));
  if (!aktif) await db.delete(schema.session).where(eq(schema.session.userId, id));
  revalidatePath("/guru/pengaturan");
}
