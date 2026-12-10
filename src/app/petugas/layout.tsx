import Link from "next/link";
import { LogOut } from "lucide-react";
import { signOut } from "@/app/actions/auth";
import { Brand } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { requirePetugas } from "@/lib/session";

/** Tampilan petugas input: Saldo dan Rekap (baca saja) serta Input Setoran (usulan). */
export default async function PetugasLayout({ children }: { children: React.ReactNode }) {
  const user = await requirePetugas();
  return (
    <div className="min-h-dvh">
      <header className="no-print sticky top-0 z-30 border-b bg-card/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2.5 sm:px-6 lg:px-8">
          <Brand href="/petugas" />
          <nav aria-label="Menu petugas" className="flex flex-1 items-center gap-1 text-sm font-semibold">
            <Link href="/petugas" className="rounded-lg px-3 py-2 hover:bg-muted">Saldo</Link>
            <Link href="/petugas/rekap" className="rounded-lg px-3 py-2 hover:bg-muted">Rekap</Link>
            <Link href="/petugas/setor" className="rounded-lg px-3 py-2 hover:bg-muted">Input setoran</Link>
          </nav>
          <div className="flex items-center gap-1">
            <span className="max-w-40 truncate text-sm font-semibold">{user.name.split(" ")[0]}</span>
            <ThemeToggle className="size-9" />
            <form action={signOut}>
              <button className="flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-muted-foreground hover:bg-muted hover:text-foreground">
                <LogOut className="size-4" /> Keluar
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
    </div>
  );
}
