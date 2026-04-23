import React, { useEffect, useRef, useState } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Modal,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../App';
import { ScriptLine } from '../models/ScriptLine';
import { CalibrationProfile } from '../models/CalibrationProfile';
import { EmotionChip } from '../components/EmotionChip';
import { kramadiColor } from '../core/emotion';
import { Audio } from 'expo-av';
import {
  buildAzureSsml,
  azureSynthesizeSsml,
  defaultRateForKramadi,
  mergePercentRate,
} from '../services/azureTts';
import { extractFeatures } from '../services/features';
import { coachingScore, coachingTip } from '../services/coach';
import { Waveform } from '../components/Waveform';
import { Buffer } from 'buffer';
import {
  calibrationPlaybackRatePct,
  formatDb,
} from '../services/calibration';
import { loadCalibrationProfile } from '../services/storage';

type Props = NativeStackScreenProps<RootStackParamList, 'Rehearsal'>;

const VOICE_POOL = [
  'en-US-JennyNeural',
  'en-US-GuyNeural',
  'en-GB-SoniaNeural',
  'en-GB-RyanNeural',
  'en-AU-NatashaNeural',
  'en-AU-WilliamNeural',
  'en-IN-NeerjaNeural',
  'en-IN-PrabhatNeural',
];

const AMP_INTERVAL_MS = 50;
const FRAME_HOP_SEC = AMP_INTERVAL_MS / 1000;

function tail(samples: number[], maxLen: number): number[] {
  if (samples.length <= maxLen) return samples;
  return samples.slice(samples.length - maxLen);
}

export const RehearsalScreen: React.FC<Props> = ({ route }) => {
  const { lines, myCharacter } = route.params;

  const [cursor, setCursor] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [calibration, setCalibration] = useState<CalibrationProfile | null>(null);

  const playerRef = useRef<Audio.Sound | null>(null);
  const recRef = useRef<Audio.Recording | null>(null);
  const ampTimerRef = useRef<NodeJS.Timeout | null>(null);
  const ampsRef = useRef<number[]>([]);
  const zcrsRef = useRef<number[]>([]);

  const [liveWave, setLiveWave] = useState<number[]>([]);
  const [lastWave, setLastWave] = useState<number[]>([]);

  const [coachModal, setCoachModal] = useState<{
    visible: boolean;
    emo: string;
    score: number;
    tip: string;
    metrics?: {
      loudDbfs: number;
      wpm: number;
      pitchIqrSt: number;
      brightness: number;
      pausePct: number;
    };
  }>({
    visible: false,
    emo: 'NEU',
    score: 0,
    tip: '',
  });

  const isEnd = cursor >= lines.length;
  const isUsersTurn = !isEnd && lines[cursor].speaker === myCharacter;

  const voiceForChar = useRef<Record<string, string>>({});
  useEffect(() => {
    const chars = Array.from(new Set(lines.map((l) => l.speaker)));
    const map: Record<string, string> = {};
    chars.forEach((c, i) => {
      map[c] = VOICE_POOL[i % VOICE_POOL.length];
    });
    voiceForChar.current = map;
  }, [lines]);

  useEffect(() => {
    loadCalibrationProfile().then(setCalibration).catch(() => undefined);
    return () => {
      if (playerRef.current) {
        playerRef.current.unloadAsync();
      }
      if (ampTimerRef.current) clearInterval(ampTimerRef.current);
    };
  }, []);

  const speakLine = async (line: ScriptLine): Promise<void> => {
    return new Promise<void>(async (resolve, reject) => {
      try {
        const voice = voiceForChar.current[line.speaker] ?? VOICE_POOL[0];
        const playbackRatePct = calibrationPlaybackRatePct(calibration);
        const ssml = buildAzureSsml({
          voice,
          text: line.text,
          kramadi: line.emotionCode,
          rateOverride: mergePercentRate(
            defaultRateForKramadi(line.emotionCode),
            playbackRatePct
          ),
          volumeOverride: formatDb(calibration?.playbackGainDb ?? 0),
        });

        setIsSpeaking(true);
        const bytes = await azureSynthesizeSsml(ssml);
        const base64 = Buffer.from(bytes).toString('base64');
        const uri = `data:audio/mpeg;base64,${base64}`;

        if (playerRef.current) {
          await playerRef.current.unloadAsync();
        }
        const { sound } = await Audio.Sound.createAsync({ uri });
        playerRef.current = sound;

        let resolved = false;

        sound.setOnPlaybackStatusUpdate((status: any) => {
          if (!status || !status.isLoaded) return;
          if (status.didJustFinish && !resolved) {
            resolved = true;
            setIsSpeaking(false);
            sound.setOnPlaybackStatusUpdate(null);
            resolve();
          }
        });

        await sound.playAsync();
      } catch (e) {
        console.error(e);
        setIsSpeaking(false);
        Alert.alert('TTS error', String(e));
        reject(e);
      }
    });
  };

  const startAutoReadFrom = async (startIndex: number) => {
    if (isSpeaking) return;

    let i = startIndex;
    while (i < lines.length) {
      const l = lines[i];
      if (l.speaker === myCharacter) {
        setCursor(i);
        return;
      }

      await speakLine(l);
      i += 1;
      setCursor(i);
    }

    setCursor(lines.length);
  };

  const startAutoRead = () => {
    startAutoReadFrom(cursor);
  };

  const skipToMyLine = () => {
    let i = cursor;
    while (i < lines.length && lines[i].speaker !== myCharacter) {
      i++;
    }
    setCursor(i);
  };

  const continueAfterUser = () => {
    let next = cursor;

    if (next < lines.length && lines[next].speaker === myCharacter) {
      next++;
    }

    setCursor(next);
    setTimeout(() => startAutoReadFrom(next), 20);
  };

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
      console.error(e);
      Alert.alert('Recording error', String(e));
    }
  };

  const stopAndCoach = async () => {
    if (!recRef.current) return;

    try {
      ampTimerRef.current && clearInterval(ampTimerRef.current);
      ampTimerRef.current = null;

      await recRef.current.stopAndUnloadAsync();
      recRef.current = null;
      setIsRecording(false);

      const amps = ampsRef.current;
      if (amps.length < 6) {
        Alert.alert(
          'No signal',
          'No mic signal detected. Try again or check your device mic.'
        );
        return;
      }

      setLastWave(amps);
      setLiveWave([]);

      const line = lines[cursor];
      const fx = extractFeatures({
        amplitudes: amps,
        zcrs: zcrsRef.current,
        frameHopSec: FRAME_HOP_SEC,
        lineText: line.text,
      });

      const targetEmotion = line.intendedEmotionId ?? line.emotionCode;
      const realScore = coachingScore({
        emo: targetEmotion,
        loudDbfs: fx.loudDbfs,
        wpm: fx.wpm,
        pitchIqrSt: fx.pitchIqrSt,
        brightness: fx.brightness,
        pausePct: fx.pausePct,
        calibration,
      });
      const realTip = coachingTip({
        emo: targetEmotion,
        loudDbfs: fx.loudDbfs,
        wpm: fx.wpm,
        pitchIqrSt: fx.pitchIqrSt,
        brightness: fx.brightness,
        pausePct: fx.pausePct,
        calibration,
      });

      setCoachModal({
        visible: true,
        emo: line.intendedLabel ?? line.emotionCode,
        score: realScore,
        tip: realTip,
        metrics: {
          loudDbfs: fx.loudDbfs,
          wpm: fx.wpm,
          pitchIqrSt: fx.pitchIqrSt,
          brightness: fx.brightness,
          pausePct: fx.pausePct,
        },
      });
    } catch (e) {
      console.error(e);
      setIsRecording(false);
      Alert.alert('Stop failed', String(e));
    }
  };

  const waveformSamples = isRecording ? liveWave : lastWave;

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.mainCard}>
          <View style={styles.topMetaRow}>
            <Text style={styles.progressText}>
              Line {Math.min(cursor + 1, lines.length)} of {lines.length}
            </Text>
            {calibration && (
              <Text style={styles.calibrationText}>
                Calibrated: {calibration.baselineWpm.toFixed(0)} WPM baseline
              </Text>
            )}
          </View>

          <View style={styles.topRow}>
            <View style={styles.topControls}>
              <TouchableOpacity
                style={[styles.btn, isSpeaking && styles.btnDisabled]}
                disabled={isSpeaking}
                onPress={startAutoRead}
              >
                <Text style={styles.btnText}>
                  {cursor === 0 ? 'Start Scene' : 'Resume Scene'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.btnGhost} onPress={skipToMyLine}>
                <Text style={styles.btnGhostText}>Jump to My Line</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.waveWrapper}>
            <View style={styles.waveCard}>
              <Text style={styles.waveLabel}>
                {isRecording
                  ? 'Recording... speak naturally'
                  : waveformSamples.length
                  ? 'Last take waveform'
                  : 'Your waveform will appear here after recording'}
              </Text>
              <Waveform samples={waveformSamples} />
            </View>
          </View>

          <FlatList
            data={lines}
            keyExtractor={(_, i) => String(i)}
            contentContainerStyle={{
              paddingHorizontal: 12,
              paddingVertical: 8,
            }}
            renderItem={({ item, index }) => {
              const selected = index === cursor;
              const mine = item.speaker === myCharacter;
              const borderColor = kramadiColor[item.emotionCode];

              return (
                <View
                  style={[
                    styles.card,
                    mine && styles.myLineCard,
                    {
                      borderColor,
                      borderWidth: selected ? 3 : 1.5,
                    },
                  ]}
                >
                  <View style={styles.cardHeader}>
                    <View
                      style={[
                        styles.avatarCircle,
                        { backgroundColor: borderColor },
                      ]}
                    >
                      <Text style={{ fontWeight: '800' }}>
                        {item.speaker.charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.speaker,
                        { fontWeight: mine ? '800' : '600' },
                      ]}
                    >
                      {item.speaker}
                    </Text>
                    {mine && (
                      <View style={styles.myLineBadge}>
                        <Text style={styles.myLineBadgeText}>YOU</Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.lineText}>{item.text}</Text>
                  <EmotionChip
                    code={item.emotionCode}
                    label={item.intendedLabel}
                  />
                </View>
              );
            }}
          />

          <View style={styles.footer}>
            {isEnd ? (
              <Text style={{ fontWeight: '600', color: '#e5e7eb' }}>
                End of script.
              </Text>
            ) : isUsersTurn ? (
              <View style={styles.footerRow}>
                <TouchableOpacity
                  style={styles.outlinedBtn}
                  onPress={isRecording ? stopAndCoach : startRecording}
                >
                  <Text style={styles.outlinedText}>
                    {isRecording ? 'Stop & Get Coaching' : 'Record My Line'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.btn, isRecording && styles.btnDisabled]}
                  disabled={isRecording}
                  onPress={continueAfterUser}
                >
                  <Text style={styles.btnText}>Continue to next line</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.footerRow}>
                <TouchableOpacity
                  style={styles.outlinedBtn}
                  onPress={async () => {
                    if (playerRef.current) await playerRef.current.stopAsync();
                  }}
                >
                  <Text style={styles.outlinedText}>Stop Audio</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.btn}
                  onPress={() =>
                    setCursor((c) => Math.min(lines.length, c + 1))
                  }
                >
                  <Text style={styles.btnText}>Next line</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>

        <Modal
          visible={coachModal.visible}
          transparent
          animationType="slide"
          onRequestClose={() =>
            setCoachModal((m) => ({ ...m, visible: false }))
          }
        >
          <View style={styles.modalBackdrop}>
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>
                Emotion coaching - {coachModal.emo}
              </Text>
              <Text style={styles.modalScore}>
                Match score: {(coachModal.score * 100).toFixed(0)}%
              </Text>
              <Text style={{ marginTop: 6, color: '#0f172a' }}>
                {coachModal.tip}
              </Text>
              {coachModal.metrics && (
                <>
                  <Text style={styles.modalSubtitle}>Your metrics:</Text>
                  <Text>
                    - Loudness: {coachModal.metrics.loudDbfs.toFixed(1)} dBFS
                  </Text>
                  <Text>- WPM: {coachModal.metrics.wpm.toFixed(1)}</Text>
                  <Text>
                    - Pitch IQR: {coachModal.metrics.pitchIqrSt.toFixed(2)} st
                  </Text>
                  <Text>
                    - Brightness: {coachModal.metrics.brightness.toFixed(2)}
                  </Text>
                  <Text>
                    - Pause %: {coachModal.metrics.pausePct.toFixed(1)}%
                  </Text>
                </>
              )}
              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={styles.outlinedBtn}
                  onPress={() =>
                    setCoachModal((m) => ({ ...m, visible: false }))
                  }
                >
                  <Text style={styles.outlinedText}>Try again</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.btn}
                  onPress={() => {
                    setCoachModal((m) => ({ ...m, visible: false }));
                    continueAfterUser();
                  }}
                >
                  <Text style={styles.btnText}>Continue script</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  mainCard: {
    flex: 1,
    margin: 12,
    borderRadius: 24,
    backgroundColor: '#020617',
    paddingBottom: 8,
    overflow: 'hidden',
  },
  topMetaRow: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  progressText: {
    color: '#e5e7eb',
    fontSize: 12,
  },
  calibrationText: {
    marginTop: 4,
    color: '#86efac',
    fontSize: 12,
  },
  topRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingTop: 8,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  topControls: {
    flexDirection: 'row',
    flex: 1,
  },
  btn: {
    flex: 1,
    backgroundColor: '#10b981',
    paddingVertical: 12,
    borderRadius: 999,
    alignItems: 'center',
    marginHorizontal: 4,
  },
  btnDisabled: {
    opacity: 0.5,
  },
  btnText: { color: 'white', fontWeight: '700' },
  btnGhost: {
    flex: 1,
    borderRadius: 999,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: '#38bdf8',
  },
  btnGhostText: {
    color: '#38bdf8',
    fontWeight: '700',
  },
  waveWrapper: {
    paddingHorizontal: 16,
    paddingBottom: 8,
    paddingTop: 4,
  },
  waveCard: {
    borderRadius: 16,
    backgroundColor: 'rgba(15,23,42,0.95)',
    padding: 8,
  },
  waveLabel: {
    fontSize: 12,
    color: '#9ca3af',
    marginBottom: 4,
  },
  card: {
    backgroundColor: 'rgba(15,23,42,0.9)',
    borderRadius: 18,
    padding: 10,
    marginVertical: 4,
  },
  myLineCard: {
    backgroundColor: '#0f766e',
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center' },
  avatarCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  speaker: { letterSpacing: 0.2, color: '#f9fafb' },
  myLineBadge: {
    marginLeft: 'auto',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: '#22c55e',
  },
  myLineBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
    color: '#052e16',
  },
  lineText: {
    marginTop: 6,
    fontSize: 16,
    lineHeight: 22,
    color: '#e5e7eb',
  },
  footer: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(148,163,184,0.3)',
  },
  footerRow: { flexDirection: 'row', alignItems: 'center' },
  outlinedBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#10b981',
    alignItems: 'center',
    marginRight: 8,
  },
  outlinedText: { color: '#a7f3d0', fontWeight: '700' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: 'white',
    padding: 16,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  modalTitle: { fontWeight: '800', fontSize: 18 },
  modalScore: {
    marginTop: 4,
    color: '#10b981',
    fontWeight: '700',
  },
  modalSubtitle: {
    marginTop: 12,
    fontWeight: '700',
  },
  modalButtons: {
    flexDirection: 'row',
    marginTop: 12,
    alignItems: 'center',
  },
});
