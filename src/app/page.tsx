import Link from "next/link";
import { KeyRound, LogIn } from "lucide-react";
import { Brand } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/session";

export default async function Beranda() {
  const guru = await getCurrentUser();
  return (
    <div className="relative min-h-dvh overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute -top-40 left-1/2 size-[34rem] -translate-x-1/2 rounded-full bg-primary/15 blur-3xl" />
      <header className="relative mx-auto flex max-w-4xl items-center justify-between px-4 py-4 sm:px-6">
        <Brand />
        <ThemeToggle />
      </header>
      <main className="relative mx-auto grid max-w-xl gap-6 px-4 pt-10 pb-16 text-center sm:px-6 sm:pt-20">
        <h1 className="text-4xl font-extrabold tracking-tight text-balance sm:text-5xl">Tabungan kelas, tercatat rapi</h1>
        <p className="text-base text-muted-foreground text-balance sm:text-lg">
          Siswa bisa melihat saldo tabungannya sendiri dengan kode dari guru. Guru mencatat setoran, penarikan, dan rekap bulanan.
        </p>
        <div className="mx-auto grid w-full max-w-sm gap-3">
          <Button asChild size="lg">
            <Link href="/cek">
              <KeyRound /> Cek saldo tabungan (siswa)
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href={guru ? "/guru" : "/masuk"}>
              <LogIn /> {guru ? "Buka halaman guru" : "Masuk sebagai guru"}
            </Link>
          </Button>
        </div>
      </main>
    </div>
  );
}
