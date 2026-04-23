import React, { useMemo, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../App';

type Props = NativeStackScreenProps<RootStackParamList, 'ScriptBuilderLines'>;

interface DraftLine {
  speaker: string;
  text: string;
}

export const ScriptBuilderLinesScreen: React.FC<Props> = ({
  route,
  navigation,
}) => {
  const { characters } = route.params;
  const [selectedSpeaker, setSelectedSpeaker] = useState(characters[0] ?? '');
  const [lineText, setLineText] = useState('');
  const [lines, setLines] = useState<DraftLine[]>([]);

  const scriptPreview = useMemo(
    () => lines.map((line) => `${line.speaker}: ${line.text}`).join('\n'),
    [lines]
  );

  const addLine = () => {
    const trimmed = lineText.trim();
    if (!selectedSpeaker || !trimmed) {
      Alert.alert('Missing line', 'Choose a character and enter the line text.');
      return;
    }

    setLines((prev) => [...prev, { speaker: selectedSpeaker, text: trimmed }]);
    setLineText('');
  };

  const continueToAnalysis = () => {
    if (!lines.length) {
      Alert.alert('No lines yet', 'Add at least one line before continuing.');
      return;
    }

    navigation.navigate('ScriptInput', { initialText: scriptPreview });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Build the script</Text>
      <Text style={styles.body}>
        Choose the speaking character, type the line, then add it to the
        script. This avoids raw syntax errors because the app formats the script
        for you.
      </Text>

      <Text style={styles.sectionTitle}>Who speaks this line?</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.characterRow}
      >
        {characters.map((character) => {
          const selected = character === selectedSpeaker;
          return (
            <TouchableOpacity
              key={character}
              style={[
                styles.characterPill,
                selected && styles.characterPillSelected,
              ]}
              onPress={() => setSelectedSpeaker(character)}
            >
              <Text
                style={[
                  styles.characterPillText,
                  selected && styles.characterPillTextSelected,
                ]}
              >
                {character}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <Text style={styles.sectionTitle}>Line text</Text>
      <TextInput
        value={lineText}
        onChangeText={setLineText}
        placeholder="Type the line here"
        style={styles.lineInput}
        multiline
      />

      <TouchableOpacity style={styles.addBtn} onPress={addLine}>
        <Text style={styles.addBtnText}>Add line</Text>
      </TouchableOpacity>

      <ScrollView style={styles.linesList}>
        {lines.map((line, index) => (
          <View key={`${line.speaker}-${index}`} style={styles.lineCard}>
            <Text style={styles.lineSpeaker}>{line.speaker}</Text>
            <Text style={styles.lineText}>{line.text}</Text>
            <TouchableOpacity
              style={styles.removeBtn}
              onPress={() =>
                setLines((prev) => prev.filter((_, itemIndex) => itemIndex !== index))
              }
            >
              <Text style={styles.removeBtnText}>Remove</Text>
            </TouchableOpacity>
          </View>
        ))}
      </ScrollView>

      <TouchableOpacity style={styles.primaryBtn} onPress={continueToAnalysis}>
        <Text style={styles.primaryBtnText}>Continue to emotion analysis</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
  sectionTitle: {
    marginTop: 16,
    marginBottom: 8,
    fontWeight: '700',
    color: '#0f172a',
  },
  characterRow: {
    maxHeight: 52,
  },
  characterPill: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    marginRight: 8,
  },
  characterPillSelected: {
    backgroundColor: '#0f766e',
    borderColor: '#0f766e',
  },
  characterPillText: {
    color: '#0f172a',
    fontWeight: '700',
  },
  characterPillTextSelected: {
    color: '#ffffff',
  },
  lineInput: {
    minHeight: 86,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 14,
    backgroundColor: '#ffffff',
    paddingHorizontal: 12,
    paddingVertical: 10,
    textAlignVertical: 'top',
  },
  addBtn: {
    marginTop: 12,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#dbeafe',
    alignItems: 'center',
  },
  addBtnText: {
    color: '#1d4ed8',
    fontWeight: '700',
  },
  linesList: {
    flex: 1,
    marginTop: 14,
  },
  lineCard: {
    marginBottom: 10,
    padding: 12,
    borderRadius: 14,
    backgroundColor: '#ffffff',
  },
  lineSpeaker: {
    fontWeight: '800',
    color: '#0f172a',
  },
  lineText: {
    marginTop: 4,
    color: '#334155',
    lineHeight: 21,
  },
  removeBtn: {
    marginTop: 8,
    alignSelf: 'flex-start',
  },
  removeBtnText: {
    color: '#b91c1c',
    fontWeight: '700',
  },
  primaryBtn: {
    marginTop: 10,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: '#0f766e',
    alignItems: 'center',
  },
  primaryBtnText: {
    color: '#ffffff',
    fontWeight: '700',
  },
});
