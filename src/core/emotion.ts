export type EmotionKey = 'ANG' | 'DIS' | 'FEA' | 'HAP' | 'SAD' | 'NEU';

export function mapHfToKramadi(hf: string): string {
  switch (hf.toLowerCase()) {
    case 'anger':   return 'ANG';
    case 'disgust': return 'DIS';
    case 'fear':    return 'FEA';
    case 'joy':     return 'HAP';
    case 'sadness': return 'SAD';
    case 'neutral':
    default:        return 'NEU';
  }
}

export function kramadiDisplay(code: string): string {
  switch (code) {
    case 'ANG': return 'Anger';
    case 'DIS': return 'Disgust';
    case 'FEA': return 'Fear';
    case 'HAP': return 'Happy/Joy';
    case 'SAD': return 'Sadness';
    default:    return 'Neutral';
  }
}

// Simple color palette (you can tweak)
export const kramadiColor: Record<string, string> = {
  ANG: '#fecaca',
  DIS: '#ccfbf1',
  FEA: '#e9d5ff',
  HAP: '#fef08a',
  SAD: '#bfdbfe',
  NEU: '#e5e7eb',
};
