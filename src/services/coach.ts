import { getEmoTarget, PctBand } from './targets';
import { CalibrationProfile } from '../models/CalibrationProfile';
import { applyCalibrationToTarget } from './calibration';

function bandScore(x: number, b: PctBand): number {
  const iqr = Math.abs(b.p75 - b.p25);
  if (iqr === 0) return x === b.p50 ? 1 : 0;
  if (x >= b.p25 && x <= b.p75) return 1;
  const dist = x < b.p25 ? b.p25 - x : x - b.p75;
  const s = 1 - dist / (2 * iqr);
  return Math.min(1, Math.max(0, s));
}

function normalizedDeviation(x: number, b: PctBand, floor = 1): number {
  const width = Math.max(floor, b.p75 - b.p25);
  if (x < b.p25) return (b.p25 - x) / width;
  if (x > b.p75) return (x - b.p75) / width;
  return 0;
}

export function coachingScore(opts: {
  emo: string;
  loudDbfs: number;
  wpm: number;
  pitchIqrSt: number;
  brightness: number;
  pausePct: number;
  calibration?: CalibrationProfile | null;
}): number {
  const {
    emo,
    loudDbfs,
    wpm,
    pitchIqrSt,
    brightness,
    pausePct,
    calibration,
  } = opts;
  const target = applyCalibrationToTarget(getEmoTarget(emo), calibration);

  const sL = bandScore(loudDbfs, target.loudDbfs);
  const sW = bandScore(wpm, target.wpm);
  const sP = bandScore(pitchIqrSt, target.pitchIqrSt);
  const sB = bandScore(brightness, target.brightness);
  const sZ = bandScore(pausePct, target.pausePct);

  return 0.35 * sL + 0.30 * sW + 0.20 * sP + 0.10 * sB + 0.05 * sZ;
}

export function coachingTip(opts: {
  emo: string;
  loudDbfs: number;
  wpm: number;
  pitchIqrSt: number;
  brightness: number;
  pausePct: number;
  calibration?: CalibrationProfile | null;
}): string {
  const {
    emo,
    loudDbfs,
    wpm,
    pitchIqrSt,
    brightness,
    pausePct,
    calibration,
  } = opts;
  const target = applyCalibrationToTarget(getEmoTarget(emo), calibration);

  const deviations = [
    {
      amount: normalizedDeviation(wpm, target.wpm),
      tip:
        wpm < target.wpm.p25
          ? 'Increase the pace slightly so the line carries more forward motion.'
          : 'Slow the pace slightly so the line has more control and shape.',
    },
    {
      amount: normalizedDeviation(loudDbfs, target.loudDbfs),
      tip:
        loudDbfs < target.loudDbfs.p25
          ? 'Project a little more so the line has stronger vocal presence.'
          : 'Pull the volume back slightly so the delivery feels less forced.',
    },
    {
      amount: normalizedDeviation(pitchIqrSt, target.pitchIqrSt),
      tip:
        pitchIqrSt < target.pitchIqrSt.p25
          ? 'Use a little more pitch movement so the line sounds less flat.'
          : 'Keep the pitch contour steadier so the line does not become over-shaped.',
    },
    {
      amount: normalizedDeviation(brightness, target.brightness, 0.1),
      tip:
        brightness < target.brightness.p25
          ? 'Brighten the tone slightly with clearer articulation on key words.'
          : 'Soften the edge of the tone slightly so it sounds less sharp.',
    },
    {
      amount: normalizedDeviation(pausePct, target.pausePct),
      tip:
        pausePct < target.pausePct.p25
          ? 'Leave a little more space between phrases so the line can breathe.'
          : 'Trim the pauses slightly so the delivery stays connected.',
    },
  ];

  const strongest = deviations.reduce((best, current) =>
    current.amount > best.amount ? current : best
  );

  if (strongest.amount <= 0) {
    return 'Nice! You are within the target band for this intended emotion.';
  }

  return strongest.tip;
}
