export interface CalibrationProfile {
  baselineLoudDbfs: number;
  baselineWpm: number;
  baselinePausePct: number;
  playbackGainDb: number;
  savedAt: string;
  sampleText: string;
}

export interface SavedScript {
  id: string;
  title: string;
  text: string;
  savedAt: string;
}
