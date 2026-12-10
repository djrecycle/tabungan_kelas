"use client";

import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { buatKelas, tambahSiswa, ubahKelas, ubahSiswa } from "@/app/actions/kelas";
import { FormMessage } from "@/components/form-message";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit";
import { initialState, type ActionResult } from "@/lib/action-result";

/** Tampilkan pesan sukses sebagai toast. */
function useToast(state: ActionResult<unknown>, setelah?: () => void) {
  const terakhir = useRef<ActionResult<unknown> | null>(null);
  useEffect(() => {
    if (state !== terakhir.current && state.ok && state.message) {
      toast.success(state.message);
      setelah?.();
    }
    terakhir.current = state;
  }, [state, setelah]);
}

export function BuatKelasForm() {
  const [state, action] = useActionState(buatKelas, initialState);
  const e = state.fieldErrors ?? {};
  return (
    <form action={action} className="grid gap-4">
      <Field label="Nama kelas" htmlFor="nama" hint="mis. 9B" error={e.nama}>
        <Input id="nama" name="nama" maxLength={30} defaultValue={state.values?.nama} required />
      </Field>
      <Field label="Tahun ajaran (opsional)" htmlFor="tahunAjaran" hint="mis. 2026/2027">
        <Input id="tahunAjaran" name="tahunAjaran" maxLength={20} defaultValue={state.values?.tahunAjaran} />
      </Field>
      <FormMessage state={state} />
      <SubmitButton pendingText="Membuat…">Buat kelas</SubmitButton>
    </form>
  );
}

export function UbahKelasForm({ kelas }: { kelas: { id: string; nama: string; tahunAjaran: string | null; aktif: boolean } }) {
  const [state, action] = useActionState(ubahKelas, initialState);
  useToast(state);
  const e = state.fieldErrors ?? {};
  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="id" value={kelas.id} />
      <Field label="Nama kelas" htmlFor="nama" error={e.nama}>
        <Input id="nama" name="nama" maxLength={30} defaultValue={kelas.nama} required />
      </Field>
      <Field label="Tahun ajaran" htmlFor="tahunAjaran">
        <Input id="tahunAjaran" name="tahunAjaran" maxLength={20} defaultValue={kelas.tahunAjaran ?? ""} />
      </Field>
      <Field label="Status" htmlFor="aktif" hint="Kelas arsip tidak muncul di pilihan kelas, datanya tetap tersimpan.">
        <Select id="aktif" name="aktif" defaultValue={kelas.aktif ? "1" : "0"}>
          <option value="1">Aktif</option>
          <option value="0">Arsip (sudah lulus)</option>
        </Select>
      </Field>
      <FormMessage state={state.ok ? initialState : state} />
      <SubmitButton variant="outline" pendingText="Menyimpan…">
        Simpan kelas
      </SubmitButton>
    </form>
  );
}

export function TambahSiswaForm({ kelasId }: { kelasId: string }) {
  const [state, action] = useActionState(tambahSiswa, initialState);
  const ref = useRef<HTMLFormElement>(null);
  useToast(state, () => ref.current?.reset());
  return (
    <form ref={ref} action={action} className="grid gap-4">
      <input type="hidden" name="kelasId" value={kelasId} />
      <Field label="Nama siswa" htmlFor="daftar" hint="Satu nama per baris. Bisa ditempel dari spreadsheet. NIS boleh ditulis setelah titik koma: SITI AMINAH;12345">
        <Textarea id="daftar" name="daftar" rows={6} defaultValue={state.ok ? "" : state.values?.daftar} required />
      </Field>
      <FormMessage state={state.ok ? initialState : state} />
      <SubmitButton pendingText="Menambahkan…">Tambah siswa</SubmitButton>
    </form>
  );
}

export function UbahSiswaForm({
  siswa,
  kelas,
}: {
  siswa: { id: string; nama: string; nis: string | null; aktif: boolean; kelasId: string };
  kelas: { id: string; nama: string }[];
}) {
  const [state, action] = useActionState(ubahSiswa, initialState);
  useToast(state);
  const e = state.fieldErrors ?? {};
  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="id" value={siswa.id} />
      <Field label="Nama" htmlFor="nama" error={e.nama}>
        <Input id="nama" name="nama" maxLength={100} defaultValue={siswa.nama} required />
      </Field>
      <Field label="NIS (opsional)" htmlFor="nis">
        <Input id="nis" name="nis" maxLength={30} defaultValue={siswa.nis ?? ""} />
      </Field>
      <Field label="Kelas" htmlFor="kelasId" hint="Pindah kelas: saldo dan riwayatnya ikut pindah.">
        <Select id="kelasId" name="kelasId" defaultValue={siswa.kelasId}>
          {kelas.map((k) => (
            <option key={k.id} value={k.id}>
              Kelas {k.nama}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Status" htmlFor="aktif" hint="Siswa nonaktif tidak muncul di Input Setoran dan kodenya tidak bisa dipakai cek saldo.">
        <Select id="aktif" name="aktif" defaultValue={siswa.aktif ? "1" : "0"}>
          <option value="1">Aktif</option>
          <option value="0">Nonaktif (pindah/keluar)</option>
        </Select>
      </Field>
      <FormMessage state={state.ok ? initialState : state} />
      <SubmitButton variant="outline" pendingText="Menyimpan…">
        Simpan data siswa
      </SubmitButton>
    </form>
  );
}
