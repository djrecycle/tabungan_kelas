import { AsyncLocalStorage } from "node:async_hooks";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { admin, username } from "better-auth/plugins";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";

/**
 * Tidak ada pendaftaran publik. Akun guru hanya dibuat oleh kode server tepercaya di dalam `signupContext.run(...)`:
 *  - "setup": `npm run setup:teacher` (guru pertama, otomatis admin)
 *  - "admin": guru admin menambah guru lain di Pengaturan
 * Selain itu (mis. memanggil /api/auth/sign-up/email langsung) ditolak di `databaseHooks.user.create.before`.
 */
export type SignupContext = { via: "setup" | "admin"; /** Akun input saja (usulan setoran, perlu persetujuan guru). */ petugas?: boolean };
export const signupContext = new AsyncLocalStorage<SignupContext>();

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: { user: schema.user, session: schema.session, account: schema.account, verification: schema.verification },
  }),
  emailAndPassword: {
    enabled: true,
    // Lapis pertama: endpoint pendaftaran publik dimatikan.
    disableSignUp: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
  },
  session: { expiresIn: 60 * 60 * 24 * 14, updateAge: 60 * 60 * 24 },
  user: {
    additionalFields: {
      // input:false -> klien tidak pernah bisa mengisinya lewat endpoint publik
      role: { type: "string", required: false, defaultValue: "teacher", input: false },
      isAdmin: { type: "boolean", required: false, defaultValue: false, input: false },
      isPetugas: { type: "boolean", required: false, defaultValue: false, input: false },
    },
  },
  databaseHooks: {
    user: {
      create: {
        // Lapis kedua: tanpa konteks tepercaya, tidak ada akun.
        before: async (u) => {
          const ctx = signupContext.getStore();
          if (!ctx) throw new APIError("FORBIDDEN", { message: "Pendaftaran ditutup. Akun guru dibuat oleh admin." });
          const ada = await db.select({ id: schema.user.id }).from(schema.user).where(eq(schema.user.role, "teacher")).limit(1);
          // Admin pertama tidak pernah petugas. Peran petugas hanya datang dari konteks server tepercaya, bukan dari input klien.
          const petugas = ctx.via === "admin" && ctx.petugas === true && ada.length > 0;
          return { data: { ...u, role: "teacher", isAdmin: ada.length === 0, isPetugas: petugas } };
        },
      },
    },
  },
  plugins: [
    // Guru boleh masuk dengan username selain email.
    username({ minUsernameLength: 3, maxUsernameLength: 24, displayUsername: false }),
    // admin.createUser membuat akun tanpa memulai sesinya; adminRoles kosong: endpoint /api/auth/admin/* tidak bisa
    // dipanggil lewat HTTP, aplikasi memanggilnya hanya dari kodenya sendiri setelah memeriksa admin.
    admin({ defaultRole: "teacher", adminRoles: [] }),
    nextCookies(), // harus paling akhir
  ],
});
