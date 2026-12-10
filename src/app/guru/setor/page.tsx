import type { Metadata } from "next";
import Link from "next/link";
import { KelasPicker } from "@/components/kelas-picker";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { siswaKelas } from "@/lib/data";
import { pilihKelas } from "@/lib/kelas-pilihan";
import { hariIni } from "@/lib/utils";
import { SetorForm } from "./form";

export const metadata: Metadata = { title: "Input setoran" };

export default async function SetorPage({ searchParams }: { searchParams: Promise<{ kelas?: string }> }) {
  const { kelas, daftar } = await pilihKelas((await searchParams).kelas);
  if (!kelas)
    return (
      <EmptyState title="Belum ada kelas">
        Buat kelas di <Link className="font-semibold text-primary" href="/guru/kelas">Kelas & Siswa</Link> atau impor dari sheet dulu.
      </EmptyState>
    );
  const siswa = await siswaKelas(kelas.id);
  return (
    <>
      <PageHeader
        title="Input setoran"
        description="Isi nominal untuk siswa yang menabung hari ini. Kolom yang kosong dilewati. Setoran kedua di bulan yang sama otomatis dijumlahkan."
        action={<KelasPicker daftar={daftar} terpilih={kelas.id} />}
      />
      {siswa.length === 0 ? (
        <EmptyState title={`Kelas ${kelas.nama} belum punya siswa`}>
          <Link className="font-semibold text-primary" href={`/guru/kelas/${kelas.id}`}>Tambah siswa</Link> dulu.
        </EmptyState>
      ) : (
        <SetorForm key={kelas.id} kelasId={kelas.id} namaKelas={kelas.nama} hariIni={hariIni()} siswa={siswa.map((s) => ({ id: s.id, nama: s.nama, saldo: s.saldo, setorBulanIni: s.setorBulanIni }))} />
      )}
    </>
  );
}
