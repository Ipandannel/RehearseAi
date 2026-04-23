// src/components/EmotionChip.tsx
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { kramadiColor, kramadiDisplay } from '../core/emotion';

interface Props {
  /**
   * Base KRAMADI code used for colour:
   * 'ANG' | 'DIS' | 'FEA' | 'HAP' | 'SAD' | 'NEU'
   */
  code: string;

  /**
   * Optional human-readable label to display.
   * If not provided, falls back to kramadiDisplay(code).
   */
  label?: string;
}

export const EmotionChip: React.FC<Props> = ({ code, label }) => {
  const bg = kramadiColor[code] ?? kramadiColor.NEU;
  const textLabel = label ?? kramadiDisplay(code);

  return (
    <View style={[styles.container, { backgroundColor: bg, borderColor: bg }]}>
      <Text style={styles.text}>{textLabel}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  text: {
    fontWeight: '700',
  },
});
