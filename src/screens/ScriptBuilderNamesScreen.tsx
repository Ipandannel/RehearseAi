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

type Props = NativeStackScreenProps<RootStackParamList, 'ScriptBuilderNames'>;

export const ScriptBuilderNamesScreen: React.FC<Props> = ({
  route,
  navigation,
}) => {
  const { count } = route.params;
  const [names, setNames] = useState<string[]>(
    Array.from({ length: count }, (_, index) => `Character ${index + 1}`)
  );

  const duplicates = useMemo(() => {
    const normalized = names.map((name) => name.trim().toLowerCase());
    return normalized.some(
      (value, index) => value && normalized.indexOf(value) !== index
    );
  }, [names]);

  const continueToLines = () => {
    const cleaned = names.map((name) => name.trim());
    if (cleaned.some((name) => !name)) {
      Alert.alert('Missing name', 'Please enter a name for every character.');
      return;
    }
    if (duplicates) {
      Alert.alert('Duplicate names', 'Character names must be unique.');
      return;
    }

    navigation.navigate('ScriptBuilderLines', { characters: cleaned });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Name the characters</Text>
      <Text style={styles.body}>
        Give each speaking role a name. These names will be used in the guided
        line builder and later in rehearsal.
      </Text>

      <ScrollView style={styles.list}>
        {names.map((name, index) => (
          <View key={index} style={styles.card}>
            <Text style={styles.label}>Character {index + 1}</Text>
            <TextInput
              value={name}
              onChangeText={(value) =>
                setNames((prev) => {
                  const copy = [...prev];
                  copy[index] = value;
                  return copy;
                })
              }
              style={styles.input}
              placeholder={`Enter name for character ${index + 1}`}
            />
          </View>
        ))}
      </ScrollView>

      {duplicates && (
        <Text style={styles.error}>Character names must be unique.</Text>
      )}

      <TouchableOpacity style={styles.primaryBtn} onPress={continueToLines}>
        <Text style={styles.primaryBtnText}>Next: write the lines</Text>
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
  list: {
    marginTop: 18,
  },
  card: {
    marginBottom: 10,
    padding: 12,
    borderRadius: 14,
    backgroundColor: '#ffffff',
  },
  label: {
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#f8fafc',
  },
  error: {
    color: '#b91c1c',
    marginBottom: 8,
  },
  primaryBtn: {
    marginTop: 8,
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
