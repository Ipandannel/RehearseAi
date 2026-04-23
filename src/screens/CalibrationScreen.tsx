import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Audio } from 'expo-av';
import { Buffer } from 'buffer';
import { buildAzureSsml, azureSynthesizeSsml } from '../services/azureTts';
import { extractFeatures } from '../services/features';
import { Waveform } from '../components/Waveform';
import {
  calibrationPlaybackRatePct,
  formatDb,
} from '../services/calibration';
import { CalibrationProfile } from '../models/CalibrationProfile';
import {
  loadCalibrationProfile,
  saveCalibrationProfile,
} from '../services/storage';

const SAMPLE_TEXT =
  'Please read this at your normal conversational voice, as if you were speaking to another person about one metre away.';
const AMP_INTERVAL_MS = 50;
const FRAME_HOP_SEC = AMP_INTERVAL_MS / 1000;

function tail(samples: number[], maxLen: number): number[] {
  if (samples.length <= maxLen) return samples;
  return samples.slice(samples.length - maxLen);
}

export const CalibrationScreen: React.FC = () => {
  const recRef = useRef<Audio.Recording | null>(null);
  const playerRef = useRef<Audio.Sound | null>(null);
  const ampTimerRef = useRef<NodeJS.Timeout | null>(null);
  const ampsRef = useRef<number[]>([]);
  const zcrsRef = useRef<number[]>([]);

  const [isRecording, setIsRecording] = useState(false);
  const [liveWave, setLiveWave] = useState<number[]>([]);
  const [lastWave, setLastWave] = useState<number[]>([]);
  const [profile, setProfile] = useState<CalibrationProfile | null>(null);
  const [draft, setDraft] = useState<CalibrationProfile | null>(null);

  useEffect(() => {
    loadCalibrationProfile().then(setProfile).catch(() => undefined);
    return () => {
      if (ampTimerRef.current) clearInterval(ampTimerRef.current);
      if (playerRef.current) {
        playerRef.current.unloadAsync();
      }
    };
  }, []);

  const startRecording = async () => {
    try {
      const perm = await Audio.requestPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Mic permission denied');
        return;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const rec = new Audio.Recording();
      await rec.prepareToRecordAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      await rec.startAsync();
      recRef.current = rec;
      ampsRef.current = [];
      zcrsRef.current = [];
      setLiveWave([]);
      setLastWave([]);
      setIsRecording(true);

      ampTimerRef.current && clearInterval(ampTimerRef.current);
      ampTimerRef.current = setInterval(async () => {
        try {
          const status: any = await rec.getStatusAsync();
          const db = status.metering ?? -60 + Math.random() * 10;
          const norm = (Math.min(-10, Math.max(-90, db)) + 90) / 80;
          ampsRef.current.push(norm);
          zcrsRef.current.push(0.2 + 0.6 * norm);
          setLiveWave((prev) => tail([...prev, norm], 100));
        } catch {
          // ignore
        }
      }, AMP_INTERVAL_MS);
    } catch (e) {
      Alert.alert('Recording error', String(e));
    }
  };

  const stopRecording = async () => {
    if (!recRef.current) return;

    try {
      ampTimerRef.current && clearInterval(ampTimerRef.current);
      ampTimerRef.current = null;
      await recRef.current.stopAndUnloadAsync();
      recRef.current = null;
      setIsRecording(false);

      const amps = ampsRef.current;
      if (amps.length < 6) {
        Alert.alert('No signal', 'Please try the calibration reading again.');
        return;
      }

      setLastWave(amps);
      setLiveWave([]);

      const fx = extractFeatures({
        amplitudes: amps,
        zcrs: zcrsRef.current,
        frameHopSec: FRAME_HOP_SEC,
        lineText: SAMPLE_TEXT,
      });

      setDraft({
        baselineLoudDbfs: fx.loudDbfs,
        baselineWpm: fx.wpm,
        baselinePausePct: fx.pausePct,
        playbackGainDb: profile?.playbackGainDb ?? 0,
        savedAt: new Date().toISOString(),
        sampleText: SAMPLE_TEXT,
      });
    } catch (e) {
      setIsRecording(false);
      Alert.alert('Stop failed', String(e));
    }
  };

  const previewProfile = draft ?? profile;

  const playPreview = async () => {
    const current = previewProfile;
    if (!current) {
      Alert.alert('Record first', 'Please capture a normal-voice sample first.');
      return;
    }

    try {
      const ratePct = calibrationPlaybackRatePct(current);
      const bytes = await azureSynthesizeSsml(
        buildAzureSsml({
          voice: 'en-GB-SoniaNeural',
          text: SAMPLE_TEXT,
          kramadi: 'NEU',
          rateOverride: `${ratePct >= 0 ? '+' : ''}${ratePct}%`,
          volumeOverride: formatDb(current.playbackGainDb),
        })
      );

      if (playerRef.current) {
        await playerRef.current.unloadAsync();
      }

      const base64 = Buffer.from(bytes).toString('base64');
      const uri = `data:audio/mpeg;base64,${base64}`;
      const { sound } = await Audio.Sound.createAsync({ uri });
      playerRef.current = sound;
      await sound.playAsync();
    } catch (e) {
      Alert.alert('Preview error', String(e));
    }
  };

  const saveCalibration = async () => {
    if (!draft) {
      Alert.alert('Nothing to save', 'Record a calibration sample first.');
      return;
    }

    await saveCalibrationProfile(draft);
    setProfile(draft);
    Alert.alert('Saved', 'Calibration has been saved for future rehearsals.');
  };

  const adjustPlaybackGain = (delta: number) => {
    const current = draft ?? profile;
    if (!current) return;

    const next = {
      ...current,
      playbackGainDb: Math.max(-12, Math.min(12, current.playbackGainDb + delta)),
      savedAt: new Date().toISOString(),
    };

    setDraft(next);
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Voice Calibration</Text>
      <Text style={styles.body}>
        This is a practical, app-side adaptation of speech-based calibration.
        Read the sample in your normal conversational voice, then use the
        preview to trim playback so partner lines feel closer to everyday speech.
      </Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Calibration text</Text>
        <Text style={styles.sample}>{SAMPLE_TEXT}</Text>
        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={isRecording ? stopRecording : startRecording}
        >
          <Text style={styles.primaryBtnText}>
            {isRecording ? 'Stop calibration recording' : 'Record my normal voice'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.waveCard}>
        <Text style={styles.waveLabel}>
          {isRecording
            ? 'Recording in progress'
            : lastWave.length
            ? 'Last calibration waveform'
            : 'Your calibration waveform will appear here'}
        </Text>
        <Waveform samples={isRecording ? liveWave : lastWave} />
      </View>

      {previewProfile && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Captured baseline</Text>
          <Text style={styles.metric}>
            Loudness: {previewProfile.baselineLoudDbfs.toFixed(1)} dBFS
          </Text>
          <Text style={styles.metric}>
            Speaking rate: {previewProfile.baselineWpm.toFixed(1)} WPM
          </Text>
          <Text style={styles.metric}>
            Pause proportion: {previewProfile.baselinePausePct.toFixed(1)}%
          </Text>
        </View>
      )}

      {previewProfile && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Playback trim</Text>
          <Text style={styles.metric}>
            Current trim: {formatDb(previewProfile.playbackGainDb)}
          </Text>
          <Text style={styles.note}>
            Use this together with your device volume buttons. The saved trim
            also nudges partner-line playback between sessions.
          </Text>
          <View style={styles.row}>
            <TouchableOpacity
              style={styles.secondaryBtn}
              onPress={() => adjustPlaybackGain(-2)}
            >
              <Text style={styles.secondaryBtnText}>Quieter</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.secondaryBtn}
              onPress={() => adjustPlaybackGain(2)}
            >
              <Text style={styles.secondaryBtnText}>Louder</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondaryBtn} onPress={playPreview}>
              <Text style={styles.secondaryBtnText}>Play preview</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      <TouchableOpacity
        style={[styles.primaryBtn, !draft && styles.disabledBtn]}
        disabled={!draft}
        onPress={saveCalibration}
      >
        <Text style={styles.primaryBtnText}>Save calibration</Text>
      </TouchableOpacity>

      {profile && (
        <Text style={styles.footerNote}>
          Last saved: {new Date(profile.savedAt).toLocaleString()}
        </Text>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: '#f8fafc',
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0f172a',
  },
  body: {
    marginTop: 8,
    color: '#475569',
    lineHeight: 22,
  },
  card: {
    marginTop: 14,
    padding: 14,
    borderRadius: 16,
    backgroundColor: '#ffffff',
  },
  cardTitle: {
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 8,
  },
  sample: {
    color: '#111827',
    lineHeight: 22,
  },
  waveCard: {
    marginTop: 14,
    padding: 12,
    borderRadius: 16,
    backgroundColor: '#0f172a',
  },
  waveLabel: {
    color: '#cbd5e1',
    marginBottom: 6,
  },
  primaryBtn: {
    marginTop: 12,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#0f766e',
    alignItems: 'center',
  },
  primaryBtnText: {
    color: '#ffffff',
    fontWeight: '700',
  },
  secondaryBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#e2e8f0',
    alignItems: 'center',
    marginRight: 8,
  },
  secondaryBtnText: {
    color: '#0f172a',
    fontWeight: '700',
  },
  row: {
    flexDirection: 'row',
    marginTop: 10,
  },
  metric: {
    color: '#111827',
    marginTop: 4,
  },
  note: {
    color: '#475569',
    marginTop: 8,
    lineHeight: 20,
  },
  disabledBtn: {
    opacity: 0.45,
  },
  footerNote: {
    marginTop: 12,
    color: '#64748b',
    textAlign: 'center',
  },
});
