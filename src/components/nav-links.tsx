"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Ellipsis, FileUp, HandCoins, Inbox, LayoutDashboard, LogOut, QrCode, Settings, Table2, Users, X } from "lucide-react";
import { signOut } from "@/app/actions/auth";
import { cn } from "@/lib/utils";

type Item = { href: string; label: string; pendek: string; Icon: React.ComponentType<{ className?: string }>; exact?: boolean };

export const NAV: Item[] = [
  { href: "/guru", label: "Beranda", pendek: "Beranda", Icon: LayoutDashboard, exact: true },
  { href: "/guru/setor", label: "Input Setoran", pendek: "Setor", Icon: HandCoins },
  { href: "/guru/persetujuan", label: "Persetujuan", pendek: "Setuju", Icon: Inbox },
  { href: "/guru/kelas", label: "Kelas & Siswa", pendek: "Siswa", Icon: Users },
  { href: "/guru/rekap", label: "Rekap Bulanan", pendek: "Rekap", Icon: Table2 },
  { href: "/guru/kartu", label: "Kartu Kode Siswa", pendek: "Kartu", Icon: QrCode },
  { href: "/guru/impor", label: "Impor dari Sheet", pendek: "Impor", Icon: FileUp },
  { href: "/guru/pengaturan", label: "Pengaturan", pendek: "Atur", Icon: Settings },
];

const aktif = (path: string, i: Item) => (i.exact ? path === i.href : path === i.href || path.startsWith(i.href + "/"));

/** Lencana jumlah usulan yang menunggu di menu Persetujuan. */
const Lencana = ({ n }: { n: number }) =>
  n > 0 ? <span className="ml-auto grid min-w-5 place-items-center rounded-full bg-accent px-1.5 text-xs font-extrabold text-accent-foreground">{n}</span> : null;

export function SidebarNav({ menunggu = 0 }: { menunggu?: number }) {
  const path = usePathname();
  return (
    <nav aria-label="Menu utama" className="flex flex-col gap-1">
      {NAV.map((i) => {
        const on = aktif(path, i);
        return (
          <Link
            key={i.href}
            href={i.href}
            aria-current={on ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors",
              on ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <i.Icon className="size-[1.1rem]" />
            {i.label}
            {i.href === "/guru/persetujuan" && <Lencana n={menunggu} />}
          </Link>
        );
      })}
    </nav>
  );
}

/** Bilah bawah di HP: 4 menu utama + "Lainnya". */
export function BottomNav({ menunggu = 0 }: { menunggu?: number }) {
  const path = usePathname();
  const [buka, setBuka] = useState(false);
  const utama = NAV.slice(0, 4);
  const lain = NAV.slice(4);
  return (
    <>
      <nav aria-label="Menu bawah" className="no-print fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t bg-card pb-[env(safe-area-inset-bottom)] lg:hidden">
        {utama.map((i) => (
          <Link
            key={i.href}
            href={i.href}
            aria-current={aktif(path, i) ? "page" : undefined}
            className={cn("flex h-16 flex-col items-center justify-center gap-1 text-[0.7rem]", aktif(path, i) ? "font-extrabold text-primary" : "font-semibold text-muted-foreground")}
          >
            <span className="relative">
              <i.Icon className="size-6" />
              {i.href === "/guru/persetujuan" && menunggu > 0 && <span className="absolute -top-1 -right-2 grid min-w-4 place-items-center rounded-full bg-accent px-1 text-[0.65rem] font-extrabold text-accent-foreground">{menunggu}</span>}
            </span>
            {i.pendek}
          </Link>
        ))}
        <button
          type="button"
          onClick={() => setBuka(true)}
          aria-haspopup="dialog"
          className={cn("flex h-16 flex-col items-center justify-center gap-1 text-[0.7rem]", lain.some((i) => aktif(path, i)) ? "font-extrabold text-primary" : "font-semibold text-muted-foreground")}
        >
          <Ellipsis className="size-6" />
          Lainnya
        </button>
      </nav>
      {buka && (
        <div className="fixed inset-0 z-50 lg:hidden" onClick={() => setBuka(false)}>
          <div className="absolute inset-0 bg-black/40" />
          <div role="dialog" aria-label="Menu lainnya" className="absolute inset-x-0 bottom-0 rounded-t-2xl bg-card p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-2 flex items-center justify-between">
              <p className="font-bold">Menu lainnya</p>
              <button type="button" onClick={() => setBuka(false)} aria-label="Tutup" className="grid size-9 place-items-center rounded-lg hover:bg-muted">
                <X className="size-5" />
              </button>
            </div>
            <div className="grid gap-1">
              {lain.map((i) => (
                <Link key={i.href} href={i.href} onClick={() => setBuka(false)} className="flex items-center gap-3 rounded-xl px-3 py-3 font-semibold hover:bg-muted">
                  <i.Icon className="size-5 text-primary" />
                  {i.label}
                </Link>
              ))}
              <form action={signOut}>
                <button className="flex w-full items-center gap-3 rounded-xl px-3 py-3 font-semibold text-danger hover:bg-danger-soft">
                  <LogOut className="size-5" /> Keluar
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
