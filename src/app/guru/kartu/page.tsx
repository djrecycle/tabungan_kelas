import type { Metadata } from "next";
import QRCode from "qrcode";
import { KelasPicker } from "@/components/kelas-picker";
import { PrintButton } from "@/components/print-button";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { siswaKelas } from "@/lib/data";
import { pilihKelas } from "@/lib/kelas-pilihan";
import { namaRapi } from "@/lib/utils";

export const metadata: Metadata = { title: "Kartu kode siswa" };

export default async function KartuPage({ searchParams }: { searchParams: Promise<{ kelas?: string }> }) {
  const { kelas, daftar } = await pilihKelas((await searchParams).kelas);
  if (!kelas) return <EmptyState title="Belum ada kelas" />;
  const siswa = await siswaKelas(kelas.id);
  const dasar = (process.env.BETTER_AUTH_URL ?? "").replace(/\/+$/, "");
  const kartu = await Promise.all(
    siswa.map(async (s) => ({
      ...s,
      qr: await QRCode.toString(`${dasar}/cek/${s.kodeCek}`, { type: "svg", margin: 0, errorCorrectionLevel: "M" }),
    })),
  );
  return (
    <>
      <div className="no-print">
        <PageHeader
          title="Kartu kode siswa"
          description="Cetak, gunting, dan bagikan ke siswa. Kode bersifat pribadi: siapa pun yang tahu kodenya bisa melihat saldo siswa itu."
          action={
            <>
              <KelasPicker daftar={daftar} terpilih={kelas.id} />
              <PrintButton label="Cetak kartu" />
            </>
          }
        />
      </div>
      {kartu.length === 0 ? (
        <EmptyState title="Belum ada siswa aktif" />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 print:grid-cols-2 print:gap-2">
          {kartu.map((s) => (
            <div key={s.id} className="flex break-inside-avoid items-center gap-4 rounded-xl border-2 border-dashed bg-card p-4 print:rounded-none print:p-3">
              <div className="size-24 shrink-0 text-foreground [&_svg]:size-full [&_svg_path]:fill-current" dangerouslySetInnerHTML={{ __html: s.qr }} />
              <div className="min-w-0">
                <p className="text-[0.65rem] font-bold uppercase tracking-widest text-primary">Tabungan Kelas {kelas.nama}</p>
                <p className="line-clamp-2 leading-tight font-bold">{namaRapi(s.nama)}</p>
                <p className="mt-1 font-mono text-2xl font-extrabold tracking-[0.25em]">{s.kodeCek}</p>
                <p className="text-[0.7rem] text-muted-foreground">
                  Pindai, atau buka {dasar.replace(/^https?:\/\//, "") || "alamat aplikasi"}/cek
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
