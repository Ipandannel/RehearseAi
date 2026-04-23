// src/models/ScriptLine.ts

export interface ScriptLine {
  speaker: string;
  text: string;

  /**
   * Base emotion initially detected from text analysis.
   * Preserved separately so the UI can still show the original suggestion after
   * the user overrides the intended emotion.
   */
  detectedEmotionCode?: string;

  /**
   * Base KRAMADI emotion code used for:
   * - Azure TTS style
   * - fallback coaching targets when no richer intended emotion is set
   *
   * One of: 'ANG' | 'DIS' | 'FEA' | 'HAP' | 'SAD' | 'NEU'
   */
  emotionCode: string;

  /**
   * Stable intended-emotion identifier chosen by the user.
   * When present, this is the main key used to derive valence-arousal-informed
   * acoustic targets for coaching.
   */
  intendedEmotionId?: string;

  /**
   * Human-readable intended emotion label chosen by the user.
   * e.g. 'Happy', 'Surprised', 'Excited', 'Confident', 'Embarrassed', etc.
   *
   * This is used for UI display (chips, summaries).
   */
  intendedLabel?: string;
}
