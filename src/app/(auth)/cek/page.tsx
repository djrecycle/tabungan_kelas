import type { Metadata } from "next";
import Link from "next/link";
import { CekForm } from "./form";

export const metadata: Metadata = { title: "Cek saldo tabungan" };

export default function CekPage() {
  return (
    <>
      <h1 className="text-2xl font-extrabold tracking-tight">Cek saldo tabungan</h1>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">Ketik kode 6 huruf/angka dari kartu tabunganmu. Kode bisa didapat dari guru.</p>
      <CekForm />
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Guru? <Link href="/masuk" className="font-semibold text-primary underline-offset-4 hover:underline">Masuk di sini</Link>
      </p>
    </>
  );
}
