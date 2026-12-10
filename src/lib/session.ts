import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";

export type CurrentUser = { id: string; name: string; email: string; username: string | null; isAdmin: boolean; petugas: boolean };

/** Guru yang sedang masuk (di-cache per request), atau null. Akun nonaktif (banned) dianggap belum masuk. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const s = await auth.api.getSession({ headers: await headers() });
  if (!s) return null;
  const u = s.user as typeof s.user & { role?: string; isAdmin?: boolean; isPetugas?: boolean; banned?: boolean | null; username?: string | null };
  if (u.banned || u.role !== "teacher") return null;
  return { id: u.id, name: u.name, email: u.email, username: u.username ?? null, isAdmin: Boolean(u.isAdmin), petugas: Boolean(u.isPetugas) };
});

/**
 * Halaman dan aksi khusus guru penuh. Dipanggil di layout /guru DAN di setiap server action.
 * Petugas input SENGAJA ditolak di sini (dialihkan ke /petugas), jadi aksi lama tidak terbuka untuk petugas.
 */
export async function requireTeacher(): Promise<CurrentUser> {
  const u = await getCurrentUser();
  if (!u) redirect("/masuk");
  if (u.petugas) redirect("/petugas");
  return u;
}

/** Guru penuh atau petugas input. Hanya untuk halaman/aksi yang memang boleh dipakai petugas. */
export async function requireStaff(): Promise<CurrentUser> {
  const u = await getCurrentUser();
  if (!u) redirect("/masuk");
  return u;
}

/** Khusus petugas input (halaman /petugas dan aksi usulan). Guru penuh dialihkan ke /guru. */
export async function requirePetugas(): Promise<CurrentUser> {
  const u = await requireStaff();
  if (!u.petugas) redirect("/guru");
  return u;
}

export async function requireAdmin(): Promise<CurrentUser> {
  const u = await requireTeacher();
  if (!u.isAdmin) redirect("/guru");
  return u;
}
