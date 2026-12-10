#!/usr/bin/env bash
# Backup sebelum deploy (pola yang sama dengan backup.sh LMS Harmoni; dipakai tombol "Backup & Deploy" di Ruang Kerja).
# 1) membuat dump database baru di VPS (scripts/backup.sh), 2) menyalinnya ke laptop (scripts/tarik-backup.sh).
# Kalau salah satu gagal, skrip berhenti dengan galat, sehingga `./backup.sh && ./deploy.sh` tidak lanjut deploy.
#
#   ./backup.sh
#
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"

[ -f .deploy.env ] && source .deploy.env
VPS_HOST="${VPS_HOST:?Isi VPS_HOST di .deploy.env (mis. ubuntu@203.0.113.10)}"
REMOTE_DIR="${REMOTE_DIR:-/opt/tabungan-kelas}"
SSH_KEY="${SSH_KEY:-$HOME/.ssh/id_ed25519}"
DOCKER="${DOCKER:-docker}"

echo "==> Backup database di $VPS_HOST"
ssh -i "$SSH_KEY" -o BatchMode=yes -o ConnectTimeout=15 "$VPS_HOST" "cd $REMOTE_DIR && DOCKER='$DOCKER' ./scripts/backup.sh"

echo "==> Menyalin backup ke laptop"
./scripts/tarik-backup.sh
