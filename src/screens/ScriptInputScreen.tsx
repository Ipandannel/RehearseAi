import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Button,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../App';
import { ScriptLine } from '../models/ScriptLine';
import { SavedScript } from '../models/CalibrationProfile';
import { hfTopEmotionLabel } from '../services/hfEmotion';
import { EmotionKey, mapHfToKramadi, kramadiDisplay } from '../core/emotion';
import {
  defaultIntendedIdForBase,
  getIntendedEmotionById,
  INTENDED_EMOTIONS,
} from '../core/intendedEmotions';
import {
  getPersistedAppState,
  saveLastDraftText,
  saveScriptToLibrary,
} from '../services/storage';
import {
  convertChunkToScript,
  parseStructuredScript,
} from '../services/scriptParsing';

type Props = NativeStackScreenProps<RootStackParamList, 'ScriptInput'>;

function getOptionsForLine(_baseCode: EmotionKey) {
  return INTENDED_EMOTIONS;
}

const DEFAULT_TEXT =
  "Alex: I'm so happy to see you today!\n" +
  "Jamie: I've had such a sad day...\n" +
  'Alex: What happened? You look worried.\n' +
  "Jamie: I lost my wallet and I'm scared.\n" +
  "Alex: Don't worry, we'll figure it out.\n" +
  "Jamie: Really? That's surprising...\n";

type InputMode = 'structured' | 'chunk';

export const ScriptInputScreen: React.FC<Props> = ({ navigation, route }) => {
  const [text, setText] = useState<string>(route.params?.initialText ?? DEFAULT_TEXT);
  const [inputMode, setInputMode] = useState<InputMode>('structured');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedScripts, setSavedScripts] = useState<SavedScript[]>([]);
  const [parsed, setParsed] = useState<{
    lines: ScriptLine[];
    speakers: string[];
  } | null>(null);

  useEffect(() => {
    getPersistedAppState()
      .then((state) => {
        setSavedScripts(state.savedScripts);
        if (!route.params?.initialText && text === DEFAULT_TEXT && state.lastDraftText) {
          setText(state.lastDraftText);
        }
      })
      .catch(() => undefined);
  }, [route.params?.initialText]);

  useEffect(() => {
    const handle = setTimeout(() => {
      saveLastDraftText(text).catch(() => undefined);
    }, 250);

    return () => clearTimeout(handle);
  }, [text]);

  const onConvertChunk = () => {
    setError(null);
    setParsed(null);

    const converted = convertChunkToScript(text);
    if (converted.error) {
      setError(converted.error);
      return;
    }

    setText(converted.scriptText);
    setInputMode('structured');
    if (converted.note) {
      Alert.alert('Converted to script', converted.note);
    }
  };

  const onAnalyse = async () => {
    setError(null);
    setLoading(true);
    setParsed(null);

    const chunkResult =
      inputMode === 'chunk' ? convertChunkToScript(text) : null;
    const parsedResult = chunkResult ?? parseStructuredScript(text);
    if (parsedResult.error) {
      setError(parsedResult.error);
      setLoading(false);
      return;
    }

    let scriptTextToSave = text;
    if (chunkResult) {
      scriptTextToSave = chunkResult.scriptText;
      setText(chunkResult.scriptText);
      setInputMode('structured');
      if (chunkResult.note) {
        Alert.alert('Converted to script', chunkResult.note);
      }
    }

    try {
      const analysedLines: ScriptLine[] = [];

      for (const ln of parsedResult.lines) {
        const hf = await hfTopEmotionLabel(ln.text);
        const baseCode = mapHfToKramadi(hf) as EmotionKey;
        const defaultId = defaultIntendedIdForBase(baseCode);
        const defaultIntended = getIntendedEmotionById(defaultId);

        analysedLines.push({
          ...ln,
          detectedEmotionCode: baseCode,
          emotionCode: defaultIntended?.baseKramadi ?? baseCode,
          intendedEmotionId: defaultId,
          intendedLabel: defaultIntended?.label ?? kramadiDisplay(baseCode),
        });
      }

      setParsed({
        lines: analysedLines,
        speakers: parsedResult.speakers,
      });

      await saveScriptToLibrary(scriptTextToSave);
      const state = await getPersistedAppState();
      setSavedScripts(state.savedScripts);
    } catch (e) {
      console.error(e);
      Alert.alert('Error', 'Failed to analyse emotions.');
    } finally {
      setLoading(false);
    }
  };

  const onContinue = () => {
    if (!parsed) {
      setError('Please analyse the script first.');
      return;
    }

    navigation.navigate('CharacterSelect', {
      lines: parsed.lines,
      speakers: parsed.speakers,
    });
  };

  const updateLineEmotion = (index: number, emotionId: string): void => {
    if (!parsed) return;
    const selected = getIntendedEmotionById(emotionId);
    if (!selected) return;

    const newLines = [...parsed.lines];
    const line = newLines[index];

    newLines[index] = {
      ...line,
      emotionCode: selected.baseKramadi,
      intendedEmotionId: selected.id,
      intendedLabel: selected.label,
    };

    setParsed({
      ...parsed,
      lines: newLines,
    });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.tip}>
        {inputMode === 'structured'
          ? 'Use Name: text format (one line per turn).'
          : 'Paste script text, screenplay text, or quoted dialogue and the app will convert it into editable script lines.'}
      </Text>
      <View style={styles.modeRow}>
        <TouchableOpacity
          style={[
            styles.modePill,
            inputMode === 'structured' && styles.modePillSelected,
          ]}
          onPress={() => {
            setParsed(null);
            setError(null);
            setInputMode('structured');
          }}
        >
          <Text
            style={[
              styles.modePillText,
              inputMode === 'structured' && styles.modePillTextSelected,
            ]}
          >
            Structured script
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.modePill,
            inputMode === 'chunk' && styles.modePillSelected,
          ]}
          onPress={() => {
            setParsed(null);
            setError(null);
            setInputMode('chunk');
          }}
        >
          <Text
            style={[
              styles.modePillText,
              inputMode === 'chunk' && styles.modePillTextSelected,
            ]}
          >
            Paste script input
          </Text>
        </TouchableOpacity>
      </View>
      <TouchableOpacity
        style={styles.builderBtn}
        onPress={() => navigation.navigate('ScriptBuilderSetup')}
      >
        <Text style={styles.builderBtnText}>
          Use guided builder instead
        </Text>
      </TouchableOpacity>
      <View style={styles.editor}>
        <ScrollView>
          <TextInput
            value={text}
            onChangeText={setText}
            multiline
            placeholder={
              inputMode === 'structured'
                ? 'Alex: Hello there'
                : 'Paste script text here, for example quoted dialogue or screenplay-style text.'
            }
            style={styles.textInput}
          />
        </ScrollView>
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}

      {!!savedScripts.length && (
        <View style={styles.savedSection}>
          <Text style={styles.savedTitle}>Recent scripts</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {savedScripts.map((script) => (
              <TouchableOpacity
                key={script.id}
                style={styles.savedPill}
                onPress={() => {
                  setParsed(null);
                  setText(script.text);
                }}
              >
                <Text style={styles.savedPillTitle}>{script.title}</Text>
                <Text style={styles.savedPillMeta}>
                  {new Date(script.savedAt).toLocaleDateString()}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      {parsed && (
        <View style={styles.reviewSection}>
          <Text style={styles.reviewTitle}>Emotion review</Text>
          <ScrollView style={{ maxHeight: 260 }}>
            {parsed.lines.map((ln, idx) => {
              const opts = getOptionsForLine(ln.emotionCode as EmotionKey);
              return (
                <View key={idx} style={styles.lineCard}>
                  <Text style={styles.lineSpeaker}>{ln.speaker}:</Text>
                  <Text style={styles.lineText}>{ln.text}</Text>
                  <Text style={styles.detectedText}>
                    Detected:{' '}
                    <Text style={{ fontWeight: '700' }}>
                      {kramadiDisplay(ln.detectedEmotionCode ?? ln.emotionCode)}
                    </Text>
                  </Text>
                  <Text style={styles.selectedLabel}>
                    Selected emotion:{' '}
                    <Text style={{ fontWeight: '700' }}>{ln.intendedLabel}</Text>
                  </Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={styles.pillsRow}
                  >
                    {opts.map((opt) => {
                      const isSelected = ln.intendedEmotionId === opt.id;
                      return (
                        <TouchableOpacity
                          key={opt.id}
                          style={[
                            styles.emotionPill,
                            isSelected && styles.emotionPillSelected,
                          ]}
                          onPress={() => updateLineEmotion(idx, opt.id)}
                        >
                          <Text
                            style={[
                              styles.emotionPillText,
                              isSelected && styles.emotionPillTextSelected,
                            ]}
                          >
                            {opt.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              );
            })}
          </ScrollView>
        </View>
      )}

      <View style={{ marginTop: 8 }}>
        {!parsed ? inputMode === 'chunk' ? (
          <View>
            <Button
              title="Convert chunk to script"
              onPress={onConvertChunk}
            />
            <View style={{ height: 8 }} />
            <Button
              title={loading ? 'Converting and analysing...' : 'Convert and analyse emotions'}
              disabled={loading}
              onPress={onAnalyse}
            />
          </View>
        ) : (
          <Button
            title={loading ? 'Analysing...' : 'Analyse emotions'}
            disabled={loading}
            onPress={onAnalyse}
          />
        ) : (
          <Button
            title="Continue to character selection"
            onPress={onContinue}
          />
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#f0fdf4' },
  tip: { marginBottom: 8, color: '#4b5563' },
  modeRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  modePill: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#bbf7d0',
    backgroundColor: '#ecfdf5',
    alignItems: 'center',
    marginRight: 8,
  },
  modePillSelected: {
    backgroundColor: '#22c55e',
    borderColor: '#15803d',
  },
  modePillText: {
    color: '#166534',
    fontWeight: '700',
  },
  modePillTextSelected: {
    color: '#052e16',
  },
  editor: {
    flex: 1,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.8)',
    padding: 8,
    marginBottom: 8,
  },
  textInput: {
    minHeight: 200,
    textAlignVertical: 'top',
  },
  error: { color: 'red', marginBottom: 8 },
  builderBtn: {
    marginBottom: 8,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#dbeafe',
    alignItems: 'center',
  },
  builderBtnText: {
    color: '#1d4ed8',
    fontWeight: '700',
  },
  savedSection: {
    marginBottom: 8,
  },
  savedTitle: {
    fontWeight: '700',
    color: '#166534',
    marginBottom: 4,
  },
  savedPill: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: '#dcfce7',
    marginRight: 8,
    minWidth: 150,
  },
  savedPillTitle: {
    fontWeight: '700',
    color: '#14532d',
  },
  savedPillMeta: {
    marginTop: 2,
    color: '#4b5563',
    fontSize: 12,
  },
  reviewSection: {
    marginTop: 8,
    padding: 8,
    borderRadius: 12,
    backgroundColor: '#dcfce7',
  },
  reviewTitle: {
    fontWeight: '800',
    marginBottom: 4,
    color: '#166534',
  },
  lineCard: {
    marginVertical: 4,
    padding: 8,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.9)',
  },
  lineSpeaker: {
    fontWeight: '700',
    marginBottom: 2,
  },
  lineText: {
    color: '#111827',
    marginBottom: 4,
  },
  detectedText: {
    fontSize: 12,
    color: '#4b5563',
  },
  selectedLabel: {
    fontSize: 12,
    color: '#111827',
    marginTop: 2,
  },
  pillsRow: {
    marginTop: 4,
  },
  emotionPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#a7f3d0',
    marginRight: 6,
    marginVertical: 2,
    backgroundColor: '#ecfdf5',
  },
  emotionPillSelected: {
    backgroundColor: '#22c55e',
    borderColor: '#15803d',
  },
  emotionPillText: {
    fontSize: 12,
    color: '#047857',
    fontWeight: '600',
  },
  emotionPillTextSelected: {
    color: '#052e16',
  },
});
