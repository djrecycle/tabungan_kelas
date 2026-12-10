CREATE TYPE "public"."status_usulan" AS ENUM('menunggu', 'disetujui', 'ditolak');--> statement-breakpoint
CREATE TABLE "usulan_setoran" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"paket_id" uuid NOT NULL,
	"siswa_id" uuid NOT NULL,
	"tanggal" date NOT NULL,
	"nominal" integer NOT NULL,
	"keterangan" text,
	"status" "status_usulan" DEFAULT 'menunggu' NOT NULL,
	"diinput_oleh" text,
	"diputuskan_oleh" text,
	"diputuskan_pada" timestamp with time zone,
	"alasan_tolak" text,
	"transaksi_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "usulan_nominal_positif" CHECK ("usulan_setoran"."nominal" > 0)
);
--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "is_petugas" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "usulan_setoran" ADD CONSTRAINT "usulan_setoran_siswa_id_siswa_id_fk" FOREIGN KEY ("siswa_id") REFERENCES "public"."siswa"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "usulan_setoran" ADD CONSTRAINT "usulan_setoran_diinput_oleh_user_id_fk" FOREIGN KEY ("diinput_oleh") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "usulan_setoran" ADD CONSTRAINT "usulan_setoran_diputuskan_oleh_user_id_fk" FOREIGN KEY ("diputuskan_oleh") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "usulan_setoran" ADD CONSTRAINT "usulan_setoran_transaksi_id_transaksi_id_fk" FOREIGN KEY ("transaksi_id") REFERENCES "public"."transaksi"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "usulan_status_idx" ON "usulan_setoran" USING btree ("status");--> statement-breakpoint
CREATE INDEX "usulan_paket_idx" ON "usulan_setoran" USING btree ("paket_id");--> statement-breakpoint
CREATE INDEX "usulan_diinput_idx" ON "usulan_setoran" USING btree ("diinput_oleh");