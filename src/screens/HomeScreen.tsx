import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Button } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../App';
import { getPersistedAppState } from '../services/storage';
import { SavedScript } from '../models/CalibrationProfile';

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

export const HomeScreen: React.FC<Props> = ({ navigation }) => {
  const [lastDraft, setLastDraft] = useState('');
  const [savedScripts, setSavedScripts] = useState<SavedScript[]>([]);

  useEffect(() => {
    getPersistedAppState()
      .then((state) => {
        setLastDraft(state.lastDraftText);
        setSavedScripts(state.savedScripts);
      })
      .catch(() => undefined);
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Rehearse AI</Text>
      <Text style={styles.subtitle}>
        Color-coded emotions - Multi-voice reading - Pick your role
      </Text>
      <View style={{ height: 40 }} />
      <Button
        title={lastDraft ? 'Continue Last Draft' : 'New Script'}
        onPress={() =>
          navigation.navigate('ScriptInput', {
            initialText: lastDraft || undefined,
          })
        }
      />
      <View style={{ height: 12 }} />
      <Button
        title="Guided Script Builder"
        onPress={() => navigation.navigate('ScriptBuilderSetup')}
      />
      <View style={{ height: 12 }} />
      <Button
        title="Voice Calibration"
        onPress={() => navigation.navigate('Calibration')}
      />
      <Text style={styles.helper}>
        {savedScripts.length
          ? `${savedScripts.length} recent script${savedScripts.length === 1 ? '' : 's'} saved on this device`
          : 'Scripts and calibration are saved locally on this device.'}
      </Text>
      <Text style={styles.version}>v1.0 - HF + Azure TTS (React Native)</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ecfeff',
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
  },
  subtitle: {
    marginTop: 6,
    textAlign: 'center',
    color: '#4b5563',
  },
  helper: {
    marginTop: 18,
    fontSize: 12,
    color: '#475569',
    textAlign: 'center',
  },
  version: {
    marginTop: 40,
    fontSize: 12,
    color: '#6b7280',
  },
});
