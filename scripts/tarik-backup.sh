#!/usr/bin/env bash
# Tarik backup database dari VPS ke laptop (dijalankan DI LAPTOP).
# Hanya menambah file baru; backup lama di laptop tidak dihapus walau di VPS sudah dirotasi.
#
#   ./scripts/tarik-backup.sh
#
# Tujuan bawaan: ~/backup-tabungan (di luar repo, karena isinya data siswa). Ubah dengan TUJUAN=/path.
# Server dibaca dari .deploy.env (VPS_HOST, REMOTE_DIR, SSH_KEY), sama dengan deploy.sh.
#
# Jadwal otomatis di laptop (crontab -e); rsync aman diulang, jadi dijalankan juga saat laptop menyala:
#   30 21 * * * /path/ke/tabungan_kelas/scripts/tarik-backup.sh >> ~/backup-tabungan/tarik.log 2>&1
#   @reboot sleep 120 && /path/ke/tabungan_kelas/scripts/tarik-backup.sh >> ~/backup-tabungan/tarik.log 2>&1
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

[ -f .deploy.env ] && source .deploy.env
VPS_HOST="${VPS_HOST:?Isi VPS_HOST di .deploy.env}"
REMOTE_DIR="${REMOTE_DIR:-/opt/tabungan-kelas}"
SSH_KEY="${SSH_KEY:-$HOME/.ssh/id_ed25519}"
TUJUAN="${TUJUAN:-$HOME/backup-tabungan}"

mkdir -p "$TUJUAN"
chmod 700 "$TUJUAN"

echo "==> $(date '+%F %T') Menarik backup dari $VPS_HOST:$REMOTE_DIR/backups"
rsync -az --timeout=60 --include 'tabungan-kelas-db-*.sql.gz' --exclude '*' \
  -e "ssh -i $SSH_KEY -o BatchMode=yes -o ConnectTimeout=15" \
  "$VPS_HOST:$REMOTE_DIR/backups/" "$TUJUAN/"

TERBARU="$(ls -1t "$TUJUAN"/tabungan-kelas-db-*.sql.gz 2>/dev/null | head -1 || true)"
[ -n "$TERBARU" ] || { echo "!! Tidak ada backup di $TUJUAN" >&2; exit 1; }
gzip -t "$TERBARU" || { echo "!! File rusak: $TERBARU" >&2; exit 1; }
echo "==> Selesai. $(ls "$TUJUAN"/tabungan-kelas-db-*.sql.gz | wc -l) backup di $TUJUAN, terbaru: $(basename "$TERBARU")"
