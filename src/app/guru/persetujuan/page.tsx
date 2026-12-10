import type { Metadata } from "next";
import { Inbox } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { requireTeacher } from "@/lib/session";
import { daftarMenunggu } from "@/lib/usulan";
import { PaketForm, type PaketUsulan } from "./form";

export const metadata: Metadata = { title: "Persetujuan setoran" };

export default async function PersetujuanPage() {
  await requireTeacher();
  const baris = await daftarMenunggu();
  const paket = new Map<string, PaketUsulan>();
  for (const b of baris) {
    const p = paket.get(b.paketId) ?? { paketId: b.paketId, petugas: b.petugas, dibuat: b.dibuat.toISOString(), tanggal: b.tanggal, keterangan: b.keterangan, kelas: b.kelas, baris: [] };
    p.baris.push({ id: b.id, nama: b.nama, nominal: b.nominal, siswaAktif: b.siswaAktif });
    paket.set(b.paketId, p);
  }
  return (
    <>
      <PageHeader
        title="Persetujuan setoran"
        description="Setoran dari petugas input. Saldo siswa baru bertambah setelah Anda menyetujuinya. Yang ditolak tetap tercatat beserta alasannya."
      />
      {paket.size === 0 ? (
        <EmptyState icon={<Inbox />} title="Tidak ada yang menunggu">
          Setoran baru dari petugas akan muncul di sini.
        </EmptyState>
      ) : (
        <div className="grid gap-4">
          {[...paket.values()].map((p) => (
            <PaketForm key={p.paketId} paket={p} />
          ))}
        </div>
      )}
    </>
  );
}
