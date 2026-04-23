// src/screens/EmotionReviewScreen.tsx
import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Modal,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../App';
import { ScriptLine } from '../models/ScriptLine';
import { EmotionChip } from '../components/EmotionChip';
import {
  INTENDED_EMOTIONS,
  getIntendedEmotionById,
} from '../core/intendedEmotions';

type Props = NativeStackScreenProps<RootStackParamList, 'EmotionReview'>;

export const EmotionReviewScreen: React.FC<Props> = ({ route, navigation }) => {
  const [lines, setLines] = useState<ScriptLine[]>(route.params.lines);
  const [pickerIndex, setPickerIndex] = useState<number | null>(null);

  const openPickerFor = (index: number) => {
    setPickerIndex(index);
  };

  const closePicker = () => setPickerIndex(null);

  const handleSelectIntended = (emotionId: string) => {
    if (pickerIndex === null) return;

    const selected = getIntendedEmotionById(emotionId);

    setLines((prev) => {
      const copy = [...prev];
      const ln = copy[pickerIndex];

      copy[pickerIndex] = {
        ...ln,
        intendedEmotionId: emotionId,
        intendedLabel: selected?.label ?? ln.intendedLabel,
        // IMPORTANT: override emotionCode so rehearsal uses this intent
        emotionCode: selected?.baseKramadi ?? ln.emotionCode,
      };
      return copy;
    });

    setPickerIndex(null);
  };

  const handleContinue = () => {
    navigation.navigate('CharacterSelect', {
      lines,
      speakers: route.params.speakers,
    });
  };

  const currentIntendedLabel = (ln: ScriptLine): string => {
    if (!ln.intendedEmotionId) {
      return 'Select emotion';
    }
    const emo = getIntendedEmotionById(ln.intendedEmotionId);
    return emo?.label ?? 'Select emotion';
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Review & adjust emotions</Text>
      <Text style={styles.subtitle}>
        HF suggests an emotion for each line (left). Choose the emotion you
        actually want to play on the right.
      </Text>

      <FlatList
        data={lines}
        keyExtractor={(_, i) => String(i)}
        contentContainerStyle={{ paddingVertical: 8 }}
        renderItem={({ item, index }) => (
          <View style={styles.card}>
            <Text style={styles.speaker}>{item.speaker}</Text>
            <Text style={styles.text}>{item.text}</Text>

            <View style={styles.row}>
              <View style={{ marginRight: 8 }}>
                <Text style={styles.label}>Detected:</Text>
                <EmotionChip code={item.detectedEmotionCode ?? item.emotionCode} />
              </View>

              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Intended emotion:</Text>
                <TouchableOpacity
                  style={styles.intendedBtn}
                  onPress={() => openPickerFor(index)}
                >
                  <Text style={styles.intendedText}>
                    {currentIntendedLabel(item)}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      />

      <TouchableOpacity style={styles.btn} onPress={handleContinue}>
        <Text style={styles.btnText}>Looks good – continue</Text>
      </TouchableOpacity>

      <Modal
        visible={pickerIndex !== null}
        transparent
        animationType="slide"
        onRequestClose={closePicker}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Choose intended emotion</Text>
            <FlatList
              data={INTENDED_EMOTIONS}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.modalItem}
                  onPress={() => handleSelectIntended(item.id)}
                >
                  <Text style={styles.modalItemText}>{item.label}</Text>
                </TouchableOpacity>
              )}
            />
            <TouchableOpacity style={styles.modalCancel} onPress={closePicker}>
              <Text style={styles.modalCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#f0fdf4' },
  title: { fontSize: 20, fontWeight: '800' },
  subtitle: { marginTop: 4, marginBottom: 8, color: '#4b5563' },
  card: {
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.9)',
    padding: 10,
    marginVertical: 4,
  },
  speaker: { fontWeight: '700', marginBottom: 2 },
  text: { marginBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  label: { fontSize: 12, color: '#6b7280', marginBottom: 4 },
  intendedBtn: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#10b981',
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignSelf: 'flex-start',
  },
  intendedText: { fontWeight: '700', color: '#065f46' },
  btn: {
    marginTop: 8,
    paddingVertical: 12,
    borderRadius: 999,
    alignItems: 'center',
    backgroundColor: '#10b981',
  },
  btnText: { color: 'white', fontWeight: '700' },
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
    maxHeight: '70%',
  },
  modalTitle: { fontWeight: '800', fontSize: 18, marginBottom: 8 },
  modalItem: {
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e5e7eb',
  },
  modalItemText: { fontSize: 16 },
  modalCancel: {
    marginTop: 8,
    alignSelf: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  modalCancelText: { color: '#6b7280', fontWeight: '600' },
});
