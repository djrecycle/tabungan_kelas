"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { APIError } from "better-auth/api";
import { z } from "zod";
import { zodError } from "@/lib/action-result-server";
import { fail, succeed, type ActionResult } from "@/lib/action-result";
import { auth } from "@/lib/auth";
import { rateLimit } from "@/lib/ratelimit";
import { requireTeacher } from "@/lib/session";

function pesanGalatAuth(e: unknown, cadangan: string) {
  if (e instanceof APIError) {
    const code = String(e.body?.code ?? "");
    const m = String(e.body?.message ?? e.message ?? "");
    if (code === "BANNED_USER") return "Akun ini dinonaktifkan. Hubungi admin.";
    if (/invalid (email|username) or password|credential/i.test(m)) return "Email/username atau kata sandi salah.";
    if (/password/i.test(m)) return "Kata sandi tidak diterima atau salah.";
  }
  console.error("[auth]", e);
  return cadangan;
}

const loginSchema = z.object({
  identifier: z.string().trim().toLowerCase().min(1, "Isi email atau username").max(200),
  password: z.string().min(1, "Isi kata sandi"),
});

export async function login(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const p = loginSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return zodError(p.error, fd);
  const { identifier, password } = p.data;
  const rate = rateLimit(`login:${identifier}`, 8, 10 * 60 * 1000);
  if (!rate.boleh) return fail(`Terlalu banyak percobaan masuk. Coba lagi dalam ${Math.ceil(rate.secondsWait / 60)} menit.`, fd);
  try {
    if (identifier.includes("@")) await auth.api.signInEmail({ body: { email: identifier, password } });
    else await auth.api.signInUsername({ body: { username: identifier, password } });
  } catch (e) {
    return fail(pesanGalatAuth(e, "Gagal masuk. Coba lagi."), fd);
  }
  redirect("/guru");
}

export async function signOut() {
  try {
    await auth.api.signOut({ headers: await headers() });
  } catch {
    /* sesi sudah tidak ada */
  }
  redirect("/");
}

const gantiSandiSchema = z
  .object({
    current: z.string().min(1, "Isi kata sandi sekarang"),
    fresh: z.string().min(8, "Kata sandi minimal 8 karakter").max(128, "Kata sandi terlalu panjang"),
    confirmText: z.string(),
  })
  .refine((v) => v.fresh === v.confirmText, { path: ["confirmText"], message: "Kata sandi baru tidak sama" })
  .refine((v) => v.fresh !== v.current, { path: ["fresh"], message: "Kata sandi baru harus berbeda dari yang sekarang" });

export async function gantiSandi(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const user = await requireTeacher();
  const p = gantiSandiSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return zodError(p.error);
  const rate = rateLimit(`ganti-sandi:${user.id}`, 6, 10 * 60 * 1000);
  if (!rate.boleh) return fail("Terlalu banyak percobaan. Coba lagi nanti.");
  try {
    await auth.api.changePassword({ body: { currentPassword: p.data.current, newPassword: p.data.fresh, revokeOtherSessions: true }, headers: await headers() });
  } catch (e) {
    return fail(pesanGalatAuth(e, "Kata sandi tidak bisa diganti."));
  }
  return succeed("Kata sandi sudah diganti.");
}
