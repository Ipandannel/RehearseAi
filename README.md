# RehearseAi

RehearseAi is a React Native + Expo mobile app for acting rehearsal. It lets a user prepare a script, select intended emotions line by line, rehearse one role against text-to-speech partner lines, and receive immediate coaching feedback based on lightweight speech features.

## Main features

- manual script input in `Name: text` format
- pasted script conversion for larger chunks of dialogue or screenplay-style text
- guided script builder
- line-level intended-emotion review
- character selection for rehearsal
- Azure TTS playback for partner lines
- voice calibration for speaker-relative coaching
- local persistence for drafts, saved scripts, and calibration profile

## Tech stack

- React Native
- Expo
- TypeScript
- React Navigation
- Expo AV / FileSystem

## Getting started

### 1. Install dependencies

```bash
npm install
```

### 2. Create your environment file

Copy `.env.example` to `.env` and fill in your own values:

```bash
cp .env.example .env
```

If you are on Windows and using PowerShell, you can just create `.env` manually with the same variable names.

### 3. Add required environment variables

The app expects these Expo public variables:

```env
EXPO_PUBLIC_HF_TOKEN=your_huggingface_token_here
EXPO_PUBLIC_AZURE_SPEECH_KEY=your_azure_speech_key_here
EXPO_PUBLIC_AZURE_SPEECH_REGION=uksouth
```

## Running the app

Start the Expo dev server:

```bash
npm start
```

You can also use:

```bash
npm run android
npm run ios
npm run web
```

## Notes on API-dependent features

### Hugging Face emotion suggestion

The app uses a Hugging Face inference endpoint for initial text-based emotion suggestion.

If `EXPO_PUBLIC_HF_TOKEN` is missing:

- the app will still run
- emotion suggestion will fall back to `neutral`

### Azure text-to-speech

The app uses Azure Speech Services for partner-line playback and calibration preview.

If `EXPO_PUBLIC_AZURE_SPEECH_KEY` is missing:

- Azure TTS synthesis will not work
- rehearsal playback and calibration preview that depend on Azure TTS will fail

## Project structure

Important files and folders:

- [App.tsx](C:/Users/irfan/rehearse-ai-rn/App.tsx): navigation stack
- [src/screens](C:/Users/irfan/rehearse-ai-rn/src/screens): app screens
- [src/services](C:/Users/irfan/rehearse-ai-rn/src/services): parsing, targets, calibration, features, coaching, storage, TTS, and emotion services
- [src/core](C:/Users/irfan/rehearse-ai-rn/src/core): emotion and intended-emotion definitions
- [report](C:/Users/irfan/rehearse-ai-rn/report): dissertation LaTeX source

## Security note

This public repository does not store live API secrets. If you fork or clone the project, use your own Hugging Face and Azure credentials in a local `.env` file and do not commit them.
