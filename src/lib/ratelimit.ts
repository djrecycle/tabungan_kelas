/**
 * Simple in-memory rate limiter (per process). Enough to slow password guessing
 *  on a single instance; for many serverless instances use shared storage (Redis/DB).
 */
const store = new Map<string, { n: number; reset: number }>();

export function rateLimit(answerKey: string, max: number, windowMs: number): { boleh: boolean; secondsWait: number } {
  const now = Date.now();
  const e = store.get(answerKey);
  if (!e || e.reset < now) {
    store.set(answerKey, { n: 1, reset: now + windowMs });
    if (store.size > 5000) for (const [k, v] of store) if (v.reset < now) store.delete(k);
    return { boleh: true, secondsWait: 0 };
  }
  e.n += 1;
  return { boleh: e.n <= max, secondsWait: Math.ceil((e.reset - now) / 1000) };
}

/** Tanpa menambah hitungan: apakah kunci ini sedang diblokir (sudah lebih dari `max` kali dalam jendela)? */
export function sedangDibatasi(kunci: string, max: number): { ya: boolean; secondsWait: number } {
  const e = store.get(kunci);
  const now = Date.now();
  if (!e || e.reset < now) return { ya: false, secondsWait: 0 };
  return { ya: e.n >= max, secondsWait: Math.ceil((e.reset - now) / 1000) };
}
