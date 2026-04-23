// App.tsx
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { HomeScreen } from './src/screens/HomeScreen';
import { ScriptInputScreen } from './src/screens/ScriptInputScreen';
import { EmotionReviewScreen } from './src/screens/EmotionReviewScreen';
import { CharacterSelectScreen } from './src/screens/CharacterSelectScreen';
import { RehearsalScreen } from './src/screens/RehearsalScreen';
import { CalibrationScreen } from './src/screens/CalibrationScreen';
import { ScriptBuilderSetupScreen } from './src/screens/ScriptBuilderSetupScreen';
import { ScriptBuilderNamesScreen } from './src/screens/ScriptBuilderNamesScreen';
import { ScriptBuilderLinesScreen } from './src/screens/ScriptBuilderLinesScreen';
import { ScriptLine } from './src/models/ScriptLine';

export type RootStackParamList = {
  Home: undefined;
  ScriptInput: { initialText?: string } | undefined;
  EmotionReview: { lines: ScriptLine[]; speakers: string[] };
  CharacterSelect: { lines: ScriptLine[]; speakers: string[] };
  Rehearsal: { lines: ScriptLine[]; myCharacter: string };
  Calibration: undefined;
  ScriptBuilderSetup: undefined;
  ScriptBuilderNames: { count: number };
  ScriptBuilderLines: { characters: string[] };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

const App: React.FC = () => {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Home">
        <Stack.Screen
          name="Home"
          component={HomeScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="ScriptInput"
          component={ScriptInputScreen}
          options={{ title: 'Script Input' }}
        />
        <Stack.Screen
          name="EmotionReview"
          component={EmotionReviewScreen}
          options={{ title: 'Emotion Review' }}
        />
        <Stack.Screen
          name="CharacterSelect"
          component={CharacterSelectScreen}
          options={{ title: 'Choose Character' }}
        />
        <Stack.Screen
          name="Rehearsal"
          component={RehearsalScreen}
          options={{ title: 'Rehearsal' }}
        />
        <Stack.Screen
          name="Calibration"
          component={CalibrationScreen}
          options={{ title: 'Calibration' }}
        />
        <Stack.Screen
          name="ScriptBuilderSetup"
          component={ScriptBuilderSetupScreen}
          options={{ title: 'Script Builder' }}
        />
        <Stack.Screen
          name="ScriptBuilderNames"
          component={ScriptBuilderNamesScreen}
          options={{ title: 'Character Names' }}
        />
        <Stack.Screen
          name="ScriptBuilderLines"
          component={ScriptBuilderLinesScreen}
          options={{ title: 'Build Lines' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default App;
