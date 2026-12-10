"use client";

import { usePathname, useRouter } from "next/navigation";
import { Select } from "@/components/ui/input";

/** Pilihan kelas di bagian atas halaman guru. Pilihan diingat di cookie (kelas_terakhir) untuk halaman lain. */
export function KelasPicker({ daftar, terpilih }: { daftar: { id: string; nama: string }[]; terpilih: string }) {
  const router = useRouter();
  const path = usePathname();
  return (
    <Select
      aria-label="Pilih kelas"
      className="h-10 w-auto min-w-32 font-semibold"
      value={terpilih}
      onChange={(e) => {
        document.cookie = `kelas_terakhir=${e.target.value}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
        router.push(`${path}?kelas=${e.target.value}`);
      }}
    >
      {daftar.map((k) => (
        <option key={k.id} value={k.id}>
          Kelas {k.nama}
        </option>
      ))}
    </Select>
  );
}
