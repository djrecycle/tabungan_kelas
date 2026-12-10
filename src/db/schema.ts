import { sql } from "drizzle-orm";
import { boolean, check, date, index, integer, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

/*
 * Skema database Tabungan Kelas.
 *
 * Tabungan dicatat sebagai buku kas: setiap uang masuk/keluar adalah satu baris `transaksi`.
 * Saldo siswa = jumlah saldo_awal + setor - tarik - potongan dari transaksi yang tidak dibatalkan.
 * Tidak ada kolom total yang disimpan, jadi tidak ada angka yang bisa "lupa diperbarui".
 * Uang selalu disimpan sebagai rupiah bulat (integer), selalu positif; arahnya dari `jenis`.
 */

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

/* ------------------------------------------------------------------ */
/* Akun guru (tabel autentikasi mengikuti Better Auth)                 */
/* ------------------------------------------------------------------ */

/** Hanya guru yang punya akun. Siswa melihat saldonya dengan kode cek, tanpa akun. */
export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  username: text("username").unique(),
  image: text("image"),
  role: text("role").notNull().default("teacher"),
  /** Guru pertama (dibuat dengan `npm run setup:teacher`) adalah admin dan bisa menambah guru lain. */
  isAdmin: boolean("is_admin").notNull().default(false),
  /** Petugas input: hanya boleh mengusulkan setoran, yang baru masuk buku kas setelah disetujui guru. */
  isPetugas: boolean("is_petugas").notNull().default(false),
  // Dipakai plugin `admin` Better Auth: `banned = true` menonaktifkan akun guru.
  banned: boolean("banned").default(false),
  banReason: text("ban_reason"),
  banExpires: timestamp("ban_expires", { withTimezone: true }),
  ...timestamps,
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** Wajib ada untuk plugin `admin`; tidak dipakai. */
    impersonatedBy: text("impersonated_by"),
    ...timestamps,
  },
  (t) => [index("session_user_idx").on(t.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    ...timestamps,
  },
  (t) => [index("account_user_idx").on(t.userId)],
);

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  ...timestamps,
});

/* ------------------------------------------------------------------ */
/* Kelas, siswa, transaksi                                             */
/* ------------------------------------------------------------------ */

export const kelas = pgTable("kelas", {
  id: uuid("id").primaryKey().defaultRandom(),
  /** Mis. "9B". Unik supaya impor dan pilihan kelas tidak tertukar. */
  nama: text("nama").notNull().unique(),
  /** Mis. "2026/2027". Opsional. */
  tahunAjaran: text("tahun_ajaran"),
  /** Kelas yang sudah lulus/arsip disembunyikan dari pilihan kelas, datanya tetap ada. */
  aktif: boolean("aktif").notNull().default(true),
  ...timestamps,
});

export const siswa = pgTable(
  "siswa",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    kelasId: uuid("kelas_id")
      .notNull()
      .references(() => kelas.id, { onDelete: "restrict" }),
    nama: text("nama").notNull(),
    nis: text("nis"),
    /** Kode rahasia (6 huruf/angka) yang dipakai siswa untuk melihat saldonya di /cek. */
    kodeCek: text("kode_cek").notNull().unique(),
    aktif: boolean("aktif").notNull().default(true),
    ...timestamps,
  },
  (t) => [index("siswa_kelas_idx").on(t.kelasId), uniqueIndex("siswa_kelas_nama_uq").on(t.kelasId, t.nama)],
);

export const jenisTransaksiEnum = pgEnum("jenis_transaksi", ["saldo_awal", "setor", "tarik", "potongan"]);
export type JenisTransaksi = (typeof jenisTransaksiEnum.enumValues)[number];

export const transaksi = pgTable(
  "transaksi",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    siswaId: uuid("siswa_id")
      .notNull()
      .references(() => siswa.id, { onDelete: "restrict" }),
    /** Tanggal uang diterima/dikeluarkan (WIB). Rekap bulanan memakai bulan dari tanggal ini. */
    tanggal: date("tanggal").notNull(),
    jenis: jenisTransaksiEnum("jenis").notNull(),
    /** Rupiah bulat, selalu > 0. Arah (masuk/keluar) ditentukan oleh `jenis`. */
    nominal: integer("nominal").notNull(),
    keterangan: text("keterangan"),
    /** Penanda asal data impor (mis. "sheet:TABUNGAN 9B"). Kosong untuk input biasa. */
    sumber: text("sumber"),
    dicatatOleh: text("dicatat_oleh").references(() => user.id, { onDelete: "set null" }),
    /*
     * Transaksi uang tidak pernah dihapus. Kesalahan input dibatalkan: barisnya tetap ada (bisa ditelusuri),
     * tetapi tidak dihitung dalam saldo.
     */
    dibatalkanPada: timestamp("dibatalkan_pada", { withTimezone: true }),
    dibatalkanOleh: text("dibatalkan_oleh").references(() => user.id, { onDelete: "set null" }),
    alasanBatal: text("alasan_batal"),
    ...timestamps,
  },
  (t) => [
    index("transaksi_siswa_idx").on(t.siswaId),
    index("transaksi_tanggal_idx").on(t.tanggal),
    check("transaksi_nominal_positif", sql`${t.nominal} > 0`),
  ],
);

/*
 * Usulan setoran dari petugas input. Sengaja tabel terpisah dari `transaksi`: buku kas hanya berisi uang yang sudah
 * disetujui, jadi semua perhitungan saldo tidak berubah. Saat disetujui, dibuat satu baris `transaksi` (jenis setor)
 * dan `transaksi_id` menunjuk ke sana. Usulan yang ditolak tetap tersimpan (tidak dihapus) beserta alasannya.
 */
export const statusUsulanEnum = pgEnum("status_usulan", ["menunggu", "disetujui", "ditolak"]);
export type StatusUsulan = (typeof statusUsulanEnum.enumValues)[number];

export const usulanSetoran = pgTable(
  "usulan_setoran",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Usulan dari satu kali kirim formulir punya `paket_id` yang sama, supaya bisa diputuskan bersama. */
    paketId: uuid("paket_id").notNull(),
    siswaId: uuid("siswa_id")
      .notNull()
      .references(() => siswa.id, { onDelete: "restrict" }),
    tanggal: date("tanggal").notNull(),
    nominal: integer("nominal").notNull(),
    keterangan: text("keterangan"),
    status: statusUsulanEnum("status").notNull().default("menunggu"),
    diinputOleh: text("diinput_oleh").references(() => user.id, { onDelete: "set null" }),
    diputuskanOleh: text("diputuskan_oleh").references(() => user.id, { onDelete: "set null" }),
    diputuskanPada: timestamp("diputuskan_pada", { withTimezone: true }),
    alasanTolak: text("alasan_tolak"),
    /** Transaksi buku kas yang dibuat saat usulan disetujui. */
    transaksiId: uuid("transaksi_id").references(() => transaksi.id, { onDelete: "set null" }),
    ...timestamps,
  },
  (t) => [
    index("usulan_status_idx").on(t.status),
    index("usulan_paket_idx").on(t.paketId),
    index("usulan_diinput_idx").on(t.diinputOleh),
    check("usulan_nominal_positif", sql`${t.nominal} > 0`),
  ],
);
