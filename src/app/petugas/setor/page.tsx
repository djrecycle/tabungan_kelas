import type { Metadata } from "next";
import { usulkanSetoran } from "@/app/actions/usulan";
import { SetorForm } from "@/app/guru/setor/form";
import { KelasPicker } from "@/components/kelas-picker";
import { Alert, EmptyState, PageHeader } from "@/components/ui/misc";
import { siswaKelas } from "@/lib/data";
import { pilihKelas } from "@/lib/kelas-pilihan";
import { requirePetugas } from "@/lib/session";
import { hariIni } from "@/lib/utils";

export const metadata: Metadata = { title: "Input setoran" };

export default async function SetorPetugas({ searchParams }: { searchParams: Promise<{ kelas?: string }> }) {
  await requirePetugas();
  const { kelas, daftar } = await pilihKelas((await searchParams).kelas);
  if (!kelas) return <EmptyState title="Belum ada kelas">Minta guru membuat kelas atau mengimpor data dulu.</EmptyState>;
  const siswa = await siswaKelas(kelas.id);
  return (
    <>
      <PageHeader
        title="Input setoran"
        description="Isi nominal untuk siswa yang menabung. Kolom yang kosong dilewati."
        action={<KelasPicker daftar={daftar} terpilih={kelas.id} />}
      />
      <Alert kind="info" className="mb-4">
        Setoran yang Anda kirim belum menambah saldo. Saldo bertambah setelah guru menyetujuinya.
      </Alert>
      {siswa.length === 0 ? (
        <EmptyState title={`Kelas ${kelas.nama} belum punya siswa`}>Minta guru menambahkan siswa dulu.</EmptyState>
      ) : (
        <SetorForm
          key={kelas.id}
          kelasId={kelas.id}
          namaKelas={kelas.nama}
          hariIni={hariIni()}
          aksi={usulkanSetoran}
          labelSimpan="Kirim untuk disetujui"
          siswa={siswa.map((s) => ({ id: s.id, nama: s.nama, saldo: s.saldo, setorBulanIni: s.setorBulanIni }))}
        />
      )}
    </>
  );
}
