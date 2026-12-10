import { LogOut } from "lucide-react";
import { signOut } from "@/app/actions/auth";
import { Brand } from "@/components/brand";
import { BottomNav, SidebarNav } from "@/components/nav-links";
import { ThemeToggle } from "@/components/theme-toggle";
import type { CurrentUser } from "@/lib/session";

export function AppShell({ user, menunggu = 0, children }: { user: CurrentUser; menunggu?: number; children: React.ReactNode }) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[16rem_1fr]">
      <aside className="no-print sticky top-0 hidden h-dvh flex-col gap-6 border-r bg-card p-4 lg:flex">
        <Brand href="/guru" className="px-2 pt-1" />
        <div className="flex-1 overflow-y-auto">
          <SidebarNav menunggu={menunggu} />
        </div>
        <div className="rounded-xl bg-muted p-3">
          <p className="truncate text-sm font-bold">{user.name}</p>
          <p className="truncate text-xs text-muted-foreground">{user.isAdmin ? "Guru · admin" : "Guru"}</p>
          <div className="mt-2 flex items-center gap-1">
            <form action={signOut} className="flex-1">
              <button className="flex h-9 w-full items-center justify-center gap-2 rounded-lg text-sm font-semibold text-muted-foreground hover:bg-card hover:text-foreground">
                <LogOut className="size-4" /> Keluar
              </button>
            </form>
            <ThemeToggle className="size-9" />
          </div>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="no-print sticky top-0 z-30 flex items-center justify-between border-b bg-card/90 px-4 py-2.5 backdrop-blur lg:hidden">
          <Brand href="/guru" />
          <div className="flex min-w-0 items-center gap-1">
            <span className="min-w-0 truncate text-sm font-semibold">{user.name.split(" ")[0]}</span>
            <ThemeToggle className="shrink-0" />
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl px-4 pt-6 pb-28 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
      <BottomNav menunggu={menunggu} />
    </div>
  );
}
