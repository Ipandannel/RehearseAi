import { EmotionKey } from '../core/emotion';
import { getIntendedEmotionById } from '../core/intendedEmotions';

export interface PctBand {
  p25: number;
  p50: number;
  p75: number;
}

export interface EmoTarget {
  loudDbfs: PctBand;
  pitchIqrSt: PctBand;
  pausePct: PctBand;
  brightness: PctBand;
  wpm: PctBand;
}

export const kEmoTargets: Record<string, EmoTarget> = {
  ANG: {
    loudDbfs:  { p25: -31.11544132232666, p50: -25.67367935180664, p75: -21.5195255279541 },
    pitchIqrSt:{ p25:   2.20,             p50:   3.35,             p75:   5.10 },
    pausePct:  { p25:   2.9702970297029703, p50: 5.05050505050505, p75: 7.82608695652174 },
    brightness:{ p25:   1.4505544647414452, p50: 1.6482391666763265, p75: 1.9250089892684934 },
    wpm:       { p25: 267.85714285714283,  p50: 305.23255813953494, p75: 343.75 },
  },
  DIS: {
    loudDbfs:  { p25: -41.78983116149902, p50: -39.94085693359375, p75: -36.55533981323242 },
    pitchIqrSt:{ p25:   1.975,            p50:   3.35,             p75:   6.325 },
    pausePct:  { p25:   0.0,              p50:   0.0,              p75:   1.613008130081301 },
    brightness:{ p25:   1.2680612093119117, p50: 1.3928912791706018, p75: 1.5764886258056525 },
    wpm:       { p25: 227.36080609740344, p50: 267.4318188149428,  p75: 312.72904959687264 },
  },
  FEA: {
    loudDbfs:  { p25: -41.81047821044922, p50: -39.266517639160156, p75: -29.454181671142578 },
    pitchIqrSt:{ p25:   1.925,            p50:   3.05,              p75:   5.85 },
    pausePct:  { p25:   0.0,              p50:   0.0,               p75:   4.225352112676056 },
    brightness:{ p25:   1.2484763104423224, p50: 1.3835311899395204, p75: 1.609568246763621 },
    wpm:       { p25: 234.375,            p50: 282.86399797954283,  p75: 340.9090909090909 },
  },
  HAP: {
    loudDbfs:  { p25: -38.75710487365723, p50: -35.300071716308594, p75: -28.15505886077881 },
    pitchIqrSt:{ p25:   2.34375,          p50:   4.0875,            p75:   7.05 },
    pausePct:  { p25:   0.0,              p50:   2.803738317757009, p75:  5.633802816901409 },
    brightness:{ p25:   1.2684546752212893, p50: 1.4057512307772075, p75: 1.6091864697650857 },
    wpm:       { p25: 256.7407458714779,  p50: 300.0,               p75: 345.39473684210526 },
  },
  NEU: {
    loudDbfs:  { p25: -40.93834114074707, p50: -39.71748352050781,  p75: -38.03909492492676 },
    pitchIqrSt:{ p25:   2.10,             p50:   3.3625,            p75:   5.50 },
    pausePct:  { p25:   0.0,              p50:   0.0,               p75:   0.5155872113110267 },
    brightness:{ p25:   1.2068635353902089, p50: 1.29975300832138,   p75: 1.4433538036143703 },
    wpm:       { p25: 239.76023976023976, p50: 274.72813361777406,  p75: 310.0374628600956 },
  },
  SAD: {
    loudDbfs:  { p25: -43.28297996520996, p50: -41.9680061340332,   p75: -40.38714408874512 },
    pitchIqrSt:{ p25:   1.70,             p50:   2.90,              p75:   5.475 },
    pausePct:  { p25:   0.0,              p50:   0.0,               p75:   0.0 },
    brightness:{ p25:   1.188652747126421,  p50: 1.2809325417413189, p75: 1.389277917613533 },
    wpm:       { p25: 233.5311861438163,  p50: 273.1475992886781,   p75: 316.03393174070777 },
  },
};

const kBaseAnchors: Record<EmotionKey, { valence: number; arousal: number }> = {
  ANG: { valence: -0.7, arousal: 0.7 },
  DIS: { valence: -0.6, arousal: 0.3 },
  FEA: { valence: -0.8, arousal: 0.8 },
  HAP: { valence: 0.8, arousal: 0.6 },
  NEU: { valence: 0.0, arousal: 0.0 },
  SAD: { valence: -0.7, arousal: -0.4 },
};

function isBaseEmotionKey(value: string): value is EmotionKey {
  return value in kEmoTargets;
}

function blendBand(metric: keyof EmoTarget, valence: number, arousal: number): PctBand {
  const weights = Object.entries(kBaseAnchors).map(([key, anchor]) => {
    const dv = valence - anchor.valence;
    const da = arousal - anchor.arousal;
    const distSq = dv * dv + da * da;
    return {
      key: key as EmotionKey,
      weight: 1 / (0.02 + distSq),
    };
  });

  const totalWeight = weights.reduce((sum, item) => sum + item.weight, 0);
  const weighted = (pct: keyof PctBand) =>
    weights.reduce((sum, item) => {
      return sum + item.weight * kEmoTargets[item.key][metric][pct];
    }, 0) / totalWeight;

  return {
    p25: weighted('p25'),
    p50: weighted('p50'),
    p75: weighted('p75'),
  };
}

function deriveIntendedTarget(emotionId: string): EmoTarget | undefined {
  const intended = getIntendedEmotionById(emotionId);
  if (!intended) return undefined;

  return {
    loudDbfs: blendBand('loudDbfs', intended.valence, intended.arousal),
    pitchIqrSt: blendBand('pitchIqrSt', intended.valence, intended.arousal),
    pausePct: blendBand('pausePct', intended.valence, intended.arousal),
    brightness: blendBand('brightness', intended.valence, intended.arousal),
    wpm: blendBand('wpm', intended.valence, intended.arousal),
  };
}

export const getEmoTarget = (emo: string): EmoTarget => {
  if (isBaseEmotionKey(emo)) {
    return kEmoTargets[emo];
  }

  return deriveIntendedTarget(emo) ?? kEmoTargets.NEU;
};

// Flat band maps (derived from kEmoTargets to avoid duplication)
export const kBandLoudDbfs: Record<string, PctBand> = {};
export const kBandPitchIqrSt: Record<string, PctBand> = {};
export const kBandPausePct: Record<string, PctBand> = {};
export const kBandBrightness: Record<string, PctBand> = {};
export const kBandWpm: Record<string, PctBand> = {};

Object.entries(kEmoTargets).forEach(([key, emo]) => {
  kBandLoudDbfs[key] = emo.loudDbfs;
  kBandPitchIqrSt[key] = emo.pitchIqrSt;
  kBandPausePct[key] = emo.pausePct;
  kBandBrightness[key] = emo.brightness;
  kBandWpm[key] = emo.wpm;
});
