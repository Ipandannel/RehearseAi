<div align="center">

# RehearseAi

### Emotion-aware acting rehearsal, built with React Native and Expo

RehearseAi is a mobile rehearsal assistant for scripted dialogue. It helps a performer prepare a scene, choose the intended emotion of each line, rehearse against AI partner playback, and receive immediate coaching feedback after each take.

[Overview](#overview) • [Features](#features) • [Workflow](#workflow) • [Setup](#setup) • [Environment](#environment-variables) • [Project Structure](#project-structure)

</div>

---

## Overview

RehearseAi is designed around a simple rehearsal loop:

1. prepare or paste a script
2. assign intended emotion line by line
3. choose the role to rehearse
4. perform against partner-line playback
5. receive immediate coaching and try again

The project focuses on **interpretable feedback** rather than black-box scoring. Instead of returning only a label, the app uses lightweight speech features such as pace, loudness, pause percentage, pitch variability, and brightness-related proxies to generate actionable coaching.

## Features

| Area | What it does |
| --- | --- |
| Script input | Supports manual `Name: text` entry and pasted script conversion |
| Script builder | Provides a guided step-by-step script creation flow |
| Emotion review | Lets the user inspect detected emotion and override intended emotion |
| Character selection | Chooses which role belongs to the performer |
| Rehearsal loop | Plays partner lines with Azure TTS and records user turns |
| Coaching | Produces an immediate score and a single prioritised coaching tip |
| Calibration | Adapts parts of the feedback to the user's baseline voice |
| Persistence | Saves last draft, saved scripts, and calibration state locally |

## Workflow

The current app flow is shown below.

![System flow](figures/SystemFlowImage.png)

In practice, the user journey is:

- start from the home screen
- either type a formatted script, paste script text, or use the guided builder
- optionally calibrate the voice profile
- review and adjust intended emotions
- choose a character
- rehearse the scene line by line

## Tech Stack

| Layer | Tools |
| --- | --- |
| Mobile framework | React Native |
| App runtime | Expo |
| Language | TypeScript |
| Navigation | React Navigation |
| Audio / storage | Expo AV, Expo FileSystem |
| Networking | Axios |
| Emotion suggestion | Hugging Face inference API |
| Partner playback | Azure Speech Services |

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Create a local environment file

Copy `.env.example` to `.env`.

```bash
cp .env.example .env
```

If you are on Windows and using PowerShell, you can just create `.env` manually with the same variable names.

### 3. Start the app

```bash
npm start
```

You can also use:

```bash
npm run android
npm run ios
npm run web
```

## Environment Variables

RehearseAi expects the following Expo public variables:

| Variable | Purpose |
| --- | --- |
| `EXPO_PUBLIC_HF_TOKEN` | Hugging Face token for text-based emotion suggestion |
| `EXPO_PUBLIC_AZURE_SPEECH_KEY` | Azure Speech Services key for TTS |
| `EXPO_PUBLIC_AZURE_SPEECH_REGION` | Azure Speech region, e.g. `uksouth` |

Example:

```env
EXPO_PUBLIC_HF_TOKEN=your_huggingface_token_here
EXPO_PUBLIC_AZURE_SPEECH_KEY=your_azure_speech_key_here
EXPO_PUBLIC_AZURE_SPEECH_REGION=uksouth
```

## Behaviour Without API Keys

The app is safer as a public repository because live secrets are **not** stored in source control.

That means:

- if `EXPO_PUBLIC_HF_TOKEN` is missing, text emotion suggestion falls back to `neutral`
- if `EXPO_PUBLIC_AZURE_SPEECH_KEY` is missing, Azure TTS playback will not work

So the project still builds cleanly, but API-backed features require your own local credentials.

## Project Structure

| Path | Purpose |
| --- | --- |
| `App.tsx` | Navigation stack and top-level app wiring |
| `src/screens/` | User-facing screens |
| `src/services/` | Parsing, emotion lookup, targets, calibration, features, coaching, storage, and TTS |
| `src/core/` | Emotion and intended-emotion definitions |
| `src/models/` | Shared model types |
| `figures/` | Dissertation and documentation figures |
| `report` | Dissertation LaTeX source |

## Repo Notes

- This repository is public and does not include live API secrets.
- If you fork or clone the project, use your own local `.env`.
- Do not commit real Hugging Face or Azure keys back into the repository.

## Dissertation Context

This repository accompanies the RehearseAi project and its dissertation work on interpretable, emotion-aware acting rehearsal. The implementation combines script structure, intended-emotion selection, lightweight speech analysis, calibration, and immediate coaching into a single mobile workflow.

