import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";

export type CurrentUser = { id: string; name: string; email: string; username: string | null; isAdmin: boolean };

/** Guru yang sedang masuk (di-cache per request), atau null. Akun nonaktif (banned) dianggap belum masuk. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const s = await auth.api.getSession({ headers: await headers() });
  if (!s) return null;
  const u = s.user as typeof s.user & { role?: string; isAdmin?: boolean; banned?: boolean | null; username?: string | null };
  if (u.banned || u.role !== "teacher") return null;
  return { id: u.id, name: u.name, email: u.email, username: u.username ?? null, isAdmin: Boolean(u.isAdmin) };
});

/** Halaman dan aksi khusus guru. Dipanggil di layout /guru DAN di setiap server action. */
export async function requireTeacher(): Promise<CurrentUser> {
  const u = await getCurrentUser();
  if (!u) redirect("/masuk");
  return u;
}

export async function requireAdmin(): Promise<CurrentUser> {
  const u = await requireTeacher();
  if (!u.isAdmin) redirect("/guru");
  return u;
}
