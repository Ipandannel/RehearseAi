import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../App';

type Props = NativeStackScreenProps<RootStackParamList, 'ScriptBuilderSetup'>;

export const ScriptBuilderSetupScreen: React.FC<Props> = ({ navigation }) => {
  const [count, setCount] = useState(2);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>How many characters?</Text>
      <Text style={styles.body}>
        Choose the number of speaking characters in your script. The guided
        builder supports up to 10 characters.
      </Text>

      <View style={styles.grid}>
        {Array.from({ length: 10 }, (_, index) => index + 1).map((value) => {
          const selected = value === count;
          return (
            <TouchableOpacity
              key={value}
              style={[styles.countBtn, selected && styles.countBtnSelected]}
              onPress={() => setCount(value)}
            >
              <Text
                style={[
                  styles.countText,
                  selected && styles.countTextSelected,
                ]}
              >
                {value}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <TouchableOpacity
        style={styles.primaryBtn}
        onPress={() => navigation.navigate('ScriptBuilderNames', { count })}
      >
        <Text style={styles.primaryBtnText}>Next: character names</Text>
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
  grid: {
    marginTop: 24,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  countBtn: {
    width: '18%',
    marginBottom: 12,
    aspectRatio: 1,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
  },
  countBtnSelected: {
    backgroundColor: '#0f766e',
    borderColor: '#0f766e',
  },
  countText: {
    fontWeight: '800',
    color: '#0f172a',
  },
  countTextSelected: {
    color: '#ffffff',
  },
  primaryBtn: {
    marginTop: 'auto',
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
