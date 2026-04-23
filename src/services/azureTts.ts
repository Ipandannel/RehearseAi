import axios from 'axios';

const azureRegion = process.env.EXPO_PUBLIC_AZURE_SPEECH_REGION ?? 'uksouth';
const azureKey = process.env.EXPO_PUBLIC_AZURE_SPEECH_KEY ?? '';
const endpoint = `https://${azureRegion}.tts.speech.microsoft.com/cognitiveservices/v1`;
const defaultFormat = 'audio-24khz-48kbitrate-mono-mp3';

function styleForKramadi(code: string): string {
  switch (code) {
    case 'ANG': return 'angry';
    case 'SAD': return 'sad';
    case 'FEA': return 'fearful';
    case 'HAP': return 'cheerful';
    case 'DIS': return 'unfriendly';
    default:    return '';
  }
}

function rateFor(code: string): string {
  switch (code) {
    case 'ANG': return '+10%';
    case 'HAP': return '+8%';
    case 'FEA': return '-4%';
    case 'SAD': return '-8%';
    case 'DIS': return '-2%';
    default:    return '0%';
  }
}

function pitchFor(code: string): string {
  switch (code) {
    case 'ANG': return '+2%';
    case 'HAP': return '+4%';
    case 'FEA': return '-2%';
    case 'SAD': return '-4%';
    case 'DIS': return '-1%';
    default:    return '0%';
  }
}

function escapeSsml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function buildAzureSsml(opts: {
  voice: string;
  text: string;
  kramadi: string;
  degree?: number;
  styleOverride?: string;
  rateOverride?: string;
  pitchOverride?: string;
  volumeOverride?: string;
}): string {
  const {
    voice,
    text,
    kramadi,
    degree = 1.25,
    styleOverride,
    rateOverride,
    pitchOverride,
    volumeOverride,
  } = opts;

  const style = styleOverride ?? styleForKramadi(kramadi);
  const rate = rateOverride ?? rateFor(kramadi);
  const pitch = pitchOverride ?? pitchFor(kramadi);
  const volume = volumeOverride ?? 'default';
  const safe = escapeSsml(text);

  if (!style) {
    return `
<speak version="1.0" xml:lang="en-US">
  <voice name="${voice}">
    <prosody rate="${rate}" pitch="${pitch}" volume="${volume}">
      ${safe}
    </prosody>
  </voice>
</speak>`;
  }

  return `
<speak version="1.0" xml:lang="en-US" xmlns:mstts="https://www.w3.org/2001/mstts">
  <voice name="${voice}">
    <mstts:express-as style="${style}" styledegree="${degree}">
      <prosody rate="${rate}" pitch="${pitch}" volume="${volume}">
        ${safe}
      </prosody>
    </mstts:express-as>
  </voice>
</speak>`;
}

export function defaultRateForKramadi(code: string): string {
  return rateFor(code);
}

export function mergePercentRate(base: string, deltaPct: number): string {
  const parsedBase = Number(base.replace('%', '')) || 0;
  const merged = Math.round(parsedBase + deltaPct);
  return `${merged >= 0 ? '+' : ''}${merged}%`;
}

export async function azureSynthesizeSsml(
  ssml: string,
  outputFormat: string = defaultFormat
): Promise<ArrayBuffer> {
  if (!azureKey) {
    throw new Error('Azure key not configured');
  }

  const res = await axios.post(endpoint, ssml, {
    headers: {
      'Ocp-Apim-Subscription-Key': azureKey,
      'Content-Type': 'application/ssml+xml',
      'X-Microsoft-OutputFormat': outputFormat,
      'User-Agent': 'RehearseAI-RN/1.0',
    },
    responseType: 'arraybuffer',
  });

  if (res.status !== 200) {
    const text = new TextDecoder().decode(
      res.data instanceof ArrayBuffer ? res.data.slice(0, 400) : res.data
    );
    throw new Error(`Azure TTS failed: ${res.status} ${text}`);
  }

  return res.data as ArrayBuffer;
}
