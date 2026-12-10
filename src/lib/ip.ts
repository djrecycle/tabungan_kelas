import { headers } from "next/headers";

/** Alamat IP pengunjung (di belakang Caddy: X-Forwarded-For), untuk membatasi tebakan kode cek. */
export async function ipPengunjung(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "lokal";
}
