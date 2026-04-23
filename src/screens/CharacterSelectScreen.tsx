import React from 'react';
import { View, ScrollView } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../App';
import { CharacterPill } from '../components/CharacterPill';

type Props = NativeStackScreenProps<RootStackParamList, 'CharacterSelect'>;

export const CharacterSelectScreen: React.FC<Props> = ({
  route,
  navigation,
}) => {
  const { lines, speakers } = route.params;

  const goTo = (me: string) => {
    navigation.navigate('Rehearsal', { lines, myCharacter: me });
  };

  return (
    <ScrollView
      contentContainerStyle={{
        padding: 16,
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'center',
      }}
    >
      {speakers.map((s) => (
        <CharacterPill key={s} text={s} onPress={() => goTo(s)} />
      ))}
    </ScrollView>
  );
};
