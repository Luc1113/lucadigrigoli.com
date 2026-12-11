// Pure helpers for the /mixtape page. No DOM, no network.

export function sideCapacityMs(tapeMinutes) {
  return (tapeMinutes * 60000) / 2;
}

export function sideUsedMs(tracks, gapSec) {
  if (!tracks.length) return 0;
  const total = tracks.reduce((sum, t) => sum + t.durationMs, 0);
  return total + (tracks.length - 1) * gapSec * 1000;
}

export function sideStatus(tracks, tapeMinutes, gapSec) {
  const usedMs = sideUsedMs(tracks, gapSec);
  const capacityMs = sideCapacityMs(tapeMinutes);
  return {
    usedMs,
    capacityMs,
    leftMs: Math.max(0, capacityMs - usedMs),
    overMs: Math.max(0, usedMs - capacityMs),
    pct: capacityMs > 0 ? usedMs / capacityMs : 0,
  };
}

export function parseTapeMinutes(input, fallback) {
  const s = String(input ?? '').trim();
  if (s === '') return fallback;
  const n = Number(s);
  return Number.isFinite(n) && n >= 1 && n <= 240 ? n : fallback;
}

export function formatDuration(ms) {
  const total = Math.round(Math.abs(ms) / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

export function moveItem(lists, from, to) {
  const next = { pool: [...lists.pool], a: [...lists.a], b: [...lists.b] };
  const [item] = next[from.list].splice(from.index, 1);
  if (item === undefined) return next;
  const idx = Math.max(0, Math.min(to.index, next[to.list].length));
  next[to.list].splice(idx, 0, item);
  return next;
}
