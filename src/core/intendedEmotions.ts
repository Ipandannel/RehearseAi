import { EmotionKey } from './emotion';

export interface IntendedEmotion {
  id: string;          // e.g. "CALM", "DEPRESSED"
  label: string;       // e.g. "Calm"
  valence: number;     // -1..+1
  arousal: number;     // -1..+1
  baseKramadi: EmotionKey; // closest of ANG/DIS/FEA/HAP/NEU/SAD
}

// Main list for dropdown
export const INTENDED_EMOTIONS: IntendedEmotion[] = [
  { id: 'CALM',       label: 'Calm',        valence:  0.3, arousal: -0.6, baseKramadi: 'NEU' },
  { id: 'RELAXED',    label: 'Relaxed',     valence:  0.4, arousal: -0.5, baseKramadi: 'NEU' },
  { id: 'SAD',        label: 'Sad',         valence: -0.7, arousal: -0.4, baseKramadi: 'SAD' },
  { id: 'FATIGUED',   label: 'Fatigued',    valence: -0.3, arousal: -0.8, baseKramadi: 'SAD' },
  { id: 'DEPRESSED',  label: 'Depressed',   valence: -0.8, arousal: -0.7, baseKramadi: 'SAD' },
  { id: 'BORED',      label: 'Bored',       valence: -0.4, arousal: -0.6, baseKramadi: 'SAD' },
  { id: 'SLEEPY',     label: 'Sleepy',      valence:  0.0, arousal: -0.9, baseKramadi: 'NEU' },

  { id: 'CONTENT',    label: 'Content',     valence:  0.5, arousal: -0.2, baseKramadi: 'HAP' },
  { id: 'HAPPY',      label: 'Happy',       valence:  0.8, arousal:  0.6, baseKramadi: 'HAP' },
  { id: 'EXCITED',    label: 'Excited',     valence:  0.7, arousal:  0.8, baseKramadi: 'HAP' },
  { id: 'SURPRISED',  label: 'Surprised',   valence:  0.2, arousal:  0.9, baseKramadi: 'FEA' },
  { id: 'ASTONISHED', label: 'Astonished',  valence:  0.1, arousal:  0.9, baseKramadi: 'FEA' },
  { id: 'CONFIDENT',  label: 'Confident',   valence:  0.6, arousal:  0.4, baseKramadi: 'HAP' },

  { id: 'TENSE',      label: 'Tense',       valence: -0.4, arousal:  0.6, baseKramadi: 'ANG' },
  { id: 'ANGRY',      label: 'Angry',       valence: -0.7, arousal:  0.7, baseKramadi: 'ANG' },
  { id: 'AFRAID',     label: 'Afraid',      valence: -0.8, arousal:  0.8, baseKramadi: 'FEA' },
  { id: 'GUILTY',     label: 'Guilty',      valence: -0.7, arousal:  0.3, baseKramadi: 'SAD' },
  { id: 'EMBARRASSED',label: 'Embarrassed', valence: -0.5, arousal:  0.5, baseKramadi: 'FEA' },
  { id: 'DISGUSTED',  label: 'Disgusted',   valence: -0.6, arousal:  0.3, baseKramadi: 'DIS' },

  { id: 'NEUTRAL',    label: 'Neutral',     valence:  0.0, arousal:  0.0, baseKramadi: 'NEU' },
];

// Helper: look up by id
export function getIntendedEmotionById(
  id: string | undefined
): IntendedEmotion | undefined {
  if (!id) return undefined;
  return INTENDED_EMOTIONS.find((e) => e.id === id);
}

export const BASE_INTENDED_BY_KRAMADI: Record<EmotionKey, string> = {
  ANG: 'ANGRY',
  DIS: 'DISGUSTED',
  FEA: 'AFRAID',
  HAP: 'HAPPY',
  SAD: 'SAD',
  NEU: 'NEUTRAL',
};

export function defaultIntendedIdForBase(code: EmotionKey): string {
  return BASE_INTENDED_BY_KRAMADI[code] ?? 'NEUTRAL';
}

export function kramadiForIntended(id: string | undefined): EmotionKey {
  const emo = getIntendedEmotionById(id);
  return emo?.baseKramadi ?? 'NEU';
}
