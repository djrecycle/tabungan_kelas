export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  // Docker memasang AUTO_MIGRATE=1; dengan `npm run dev` jalankan `npm run db:migrate` sendiri.
  if (process.env.AUTO_MIGRATE === "1") {
    const { runMigrations } = await import("@/db/migrate");
    await runMigrations();
  }
}
