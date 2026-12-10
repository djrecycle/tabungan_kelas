import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { LoginForm } from "./form";

export const metadata: Metadata = { title: "Masuk guru" };

export default async function MasukPage() {
  if (await getCurrentUser()) redirect("/guru");
  return (
    <>
      <h1 className="text-2xl font-extrabold tracking-tight">Masuk guru</h1>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">Untuk mencatat dan merekap tabungan kelas.</p>
      <LoginForm />
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Siswa? <Link href="/cek" className="font-semibold text-primary underline-offset-4 hover:underline">Cek saldo dengan kode</Link>
      </p>
    </>
  );
}
