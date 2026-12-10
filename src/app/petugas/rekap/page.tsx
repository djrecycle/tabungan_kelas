import type { Metadata } from "next";
import { KelasPicker } from "@/components/kelas-picker";
import { PrintButton } from "@/components/print-button";
import { RekapTabel } from "@/components/rekap-tabel";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { rekapKelas } from "@/lib/data";
import { pilihKelas } from "@/lib/kelas-pilihan";
import { requirePetugas } from "@/lib/session";
import { hariIni, tanggalPanjang } from "@/lib/utils";

export const metadata: Metadata = { title: "Rekap bulanan" };

/** Rekap kelas untuk petugas, hanya lihat dan cetak (tanpa unduh Excel). */
export default async function RekapPetugas({ searchParams }: { searchParams: Promise<{ kelas?: string }> }) {
  await requirePetugas();
  const { kelas, daftar } = await pilihKelas((await searchParams).kelas);
  if (!kelas) return <EmptyState title="Belum ada kelas" />;
  const r = await rekapKelas(kelas.id);
  return (
    <>
      <PageHeader
        title={`Rekap tabungan kelas ${kelas.nama}`}
        description={<span className="hidden print:inline">Dicetak {tanggalPanjang(hariIni())}. </span>}
        action={
          <div className="no-print flex flex-wrap items-center gap-2">
            <KelasPicker daftar={daftar} terpilih={kelas.id} />
            <PrintButton />
          </div>
        }
      />
      <p className="no-print mb-3 text-sm text-muted-foreground">
        Kolom bulan berisi jumlah setoran yang sudah disetujui di bulan itu. Saldo = saldo awal + semua setoran − penarikan dan potongan. Angka dalam rupiah.
      </p>
      {r.baris.length === 0 ? <EmptyState title="Belum ada siswa di kelas ini" /> : <RekapTabel r={r} hrefSiswa={(id) => `/petugas/siswa/${id}`} />}
    </>
  );
}
