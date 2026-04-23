export function wordCount(s: string): number {
  const t = s.trim();
  return t ? t.split(/\s+/).length : 0;
}

function dbfsFromNormMedian(normMedian: number): number {
  const n = Math.min(1, Math.max(0, normMedian));
  return -90 + 80 * n; // -90..-10
}

function median(xs: number[]): number {
  if (!xs.length) return 0;
  const sorted = [...xs].sort((a, b) => a - b);
  const m = sorted.length >> 1;
  if (sorted.length % 2 === 1) return sorted[m];
  return 0.5 * (sorted[m - 1] + sorted[m]);
}

function iqr(xs: number[]): number {
  if (xs.length < 4) return 0;
  const sorted = [...xs].sort((a, b) => a - b);
  const qAt = (p: number) => {
    const idx = p * (sorted.length - 1);
    const i0 = Math.floor(idx);
    const i1 = Math.min(sorted.length - 1, i0 + 1);
    const f = idx - i0;
    return sorted[i0] * (1 - f) + sorted[i1] * f;
  };
  const q1 = qAt(0.25);
  const q3 = qAt(0.75);
  return Math.max(0, q3 - q1);
}

function meanAbsDiff(xs: number[]): number {
  if (xs.length < 2) return 0;
  let sum = 0;
  for (let i = 1; i < xs.length; i++) {
    sum += Math.abs(xs[i] - xs[i - 1]);
  }
  return sum / (xs.length - 1);
}

export interface TakeFeatures {
  durationSec: number;
  loudDbfs: number;
  wpm: number;
  pausePct: number;
  brightness: number;
  pitchIqrSt: number;
}

export function extractFeatures(opts: {
  amplitudes: number[];
  zcrs: number[];
  frameHopSec: number;
  lineText: string;
  pitchIqrStApprox?: number;
}): TakeFeatures {
  const { amplitudes, zcrs, frameHopSec, lineText, pitchIqrStApprox } = opts;

  const norms =
    amplitudes.length === 0
      ? [0]
      : amplitudes.map((v) => Math.min(1, Math.max(0, v)));

  const n = norms.length;
  const durationSec = Math.max(0, n * frameHopSec);

  const med = median(norms);
  const loudDbfs = dbfsFromNormMedian(med);

  const silThr = 0.08;
  const silent = norms.filter((v) => v < silThr).length;
  const pausePct = n === 0 ? 0 : (100 * silent) / n;

  let brightness: number;
  if (zcrs.length) {
    const z = zcrs.map((v) => Math.min(1, Math.max(0, v)));
    const avg = z.reduce((a, b) => a + b, 0) / z.length;
    brightness = 1 + avg;
  } else {
    brightness = 1 + meanAbsDiff(norms);
  }

  const iqrAmp = iqr(norms);
  const pitchIqr = Math.min(
    12,
    Math.max(0, pitchIqrStApprox ?? iqrAmp * 12)
  );

  const wc = wordCount(lineText);
  const wpm =
    durationSec <= 0.2 || wc === 0 ? 0 : (wc / durationSec) * 60.0;

  return {
    durationSec,
    loudDbfs,
    wpm,
    pausePct,
    brightness,
    pitchIqrSt: pitchIqr,
  };
}
