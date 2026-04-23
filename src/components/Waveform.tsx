// src/components/Waveform.tsx
import React from 'react';
import { View, StyleSheet } from 'react-native';

interface WaveformProps {
  samples: number[];      // values 0..1
  height?: number;
}

export const Waveform: React.FC<WaveformProps> = ({
  samples,
  height = 72,
}) => {
  const safe = samples ?? [];
  const maxBars = 80; // limit so it doesn’t get too dense

  let bars = safe;
  if (safe.length > maxBars) {
    const ratio = safe.length / maxBars;
    const down: number[] = [];
    for (let i = 0; i < maxBars; i++) {
      const idx = Math.floor(i * ratio);
      down.push(safe[idx]);
    }
    bars = down;
  }

  return (
    <View style={[styles.container, { height }]}>
      <View style={styles.inner}>
        {bars.length === 0 ? (
          <View style={styles.placeholder} />
        ) : (
          bars.map((v, i) => {
            const clamped = Math.min(1, Math.max(0, v));
            const barH = Math.max(4, clamped * height);
            return (
              <View
                key={i}
                style={[
                  styles.bar,
                  {
                    height: barH,
                    marginHorizontal: 1,
                  },
                ]}
              />
            );
          })
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  inner: {
    flex: 1,
    borderRadius: 999,
    backgroundColor: '#d1fae5', // light green
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
  },
  bar: {
    width: 3,
    borderRadius: 999,
    backgroundColor: '#10b981', // emerald
    alignSelf: 'center',
  },
  placeholder: {
    flex: 1,
  },
});
