import { CalibrationProfile } from '../models/CalibrationProfile';
import { EmoTarget, PctBand, kEmoTargets } from './targets';

const NEUTRAL_WPM = kEmoTargets.NEU.wpm.p50;
const NEUTRAL_LOUD = kEmoTargets.NEU.loudDbfs.p50;
const NEUTRAL_PAUSE = kEmoTargets.NEU.pausePct.p50;

function shiftBand(band: PctBand, delta: number): PctBand {
  return {
    p25: band.p25 + delta,
    p50: band.p50 + delta,
    p75: band.p75 + delta,
  };
}

function scaleBand(band: PctBand, factor: number): PctBand {
  return {
    p25: band.p25 * factor,
    p50: band.p50 * factor,
    p75: band.p75 * factor,
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function applyCalibrationToTarget(
  target: EmoTarget,
  profile?: CalibrationProfile | null
): EmoTarget {
  if (!profile) return target;

  const loudShift = clamp(profile.baselineLoudDbfs - NEUTRAL_LOUD, -8, 8) * 0.6;
  const wpmFactor = 1 + clamp((profile.baselineWpm - NEUTRAL_WPM) / 220, -0.18, 0.18);
  const pauseShift = clamp(profile.baselinePausePct - NEUTRAL_PAUSE, -10, 10) * 0.2;

  return {
    loudDbfs: shiftBand(target.loudDbfs, loudShift),
    pitchIqrSt: target.pitchIqrSt,
    pausePct: shiftBand(target.pausePct, pauseShift),
    brightness: target.brightness,
    wpm: scaleBand(target.wpm, wpmFactor),
  };
}

export function calibrationPlaybackRatePct(
  profile?: CalibrationProfile | null
): number {
  if (!profile) return 0;
  return Math.round(clamp((profile.baselineWpm - NEUTRAL_WPM) / 6, -12, 12));
}

export function formatDb(value: number): string {
  const rounded = Math.round(value);
  return `${rounded >= 0 ? '+' : ''}${rounded}dB`;
}
