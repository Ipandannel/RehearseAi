import { ScriptLine } from '../models/ScriptLine';

export interface ParsedScriptResult {
  lines: ScriptLine[];
  speakers: string[];
  error?: string;
}

export interface ChunkConversionResult extends ParsedScriptResult {
  scriptText: string;
  note?: string;
}

const SPEECH_VERBS = [
  'said',
  'asked',
  'replied',
  'whispered',
  'shouted',
  'murmured',
  'cried',
  'called',
  'told',
  'added',
  'answered',
  'snapped',
  'yelled',
  'warned',
  'exclaimed',
  'continued',
  'insisted',
  'admitted',
  'sighed',
  'laughed',
  'grinned',
  'muttered',
  'stammered',
  'begged',
  'ordered',
  'noted',
  'announced',
  'responded',
  'remarked',
  'explained',
  'repeated',
  'says',
  'say',
];

const SPEECH_VERB_PATTERN = SPEECH_VERBS.join('|');

function normalizeText(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/\u00a0/g, ' ');
}

function normalizeSpeaker(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');
}

function buildParsedScript(lines: ScriptLine[]): ParsedScriptResult {
  const speakersSet = new Set<string>();
  for (const line of lines) {
    speakersSet.add(line.speaker);
  }

  if (!speakersSet.size) {
    return { lines: [], speakers: [], error: 'No characters found.' };
  }

  if (speakersSet.size > 10) {
    return {
      lines: [],
      speakers: [],
      error: `Max 10 characters. Found ${speakersSet.size}.`,
    };
  }

  return {
    lines,
    speakers: Array.from(speakersSet),
  };
}

export function parseStructuredScript(raw: string): ParsedScriptResult {
  const lines: ScriptLine[] = [];
  const rows = normalizeText(raw).split('\n');

  for (let i = 0; i < rows.length; i++) {
    const ln = rows[i].trimRight();
    if (!ln.trim()) continue;
    const idx = ln.indexOf(':');
    if (idx <= 0 || idx === ln.length - 1) {
      return {
        lines: [],
        speakers: [],
        error: `Format error on line ${i + 1}. Use "Name: text".`,
      };
    }

    const name = ln.slice(0, idx).trim();
    const body = ln.slice(idx + 1).trim();
    if (!name || !body) {
      return {
        lines: [],
        speakers: [],
        error: `Format error on line ${i + 1}. Use "Name: text".`,
      };
    }

    lines.push({ speaker: normalizeSpeaker(name), text: body, emotionCode: 'NEU' });
  }

  return buildParsedScript(lines);
}

function isLikelyCueLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed || trimmed.includes(':')) return false;
  if (trimmed.length > 30) return false;
  if (!/^[A-Z][A-Z\s'\-()]+$/.test(trimmed)) return false;
  const words = trimmed.split(/\s+/);
  return words.length >= 1 && words.length <= 4;
}

function parseCueBlocks(raw: string): ScriptLine[] {
  const rows = normalizeText(raw).split('\n');
  const lines: ScriptLine[] = [];
  let currentSpeaker = '';
  let buffer: string[] = [];

  const flush = () => {
    const text = buffer.join(' ').replace(/\s+/g, ' ').trim();
    if (currentSpeaker && text) {
      lines.push({
        speaker: normalizeSpeaker(currentSpeaker),
        text,
        emotionCode: 'NEU',
      });
    }
    buffer = [];
  };

  for (const row of rows) {
    const trimmed = row.trim();
    if (!trimmed) {
      flush();
      currentSpeaker = '';
      continue;
    }

    if (isLikelyCueLine(trimmed)) {
      flush();
      currentSpeaker = trimmed.replace(/[()]/g, '').trim();
      continue;
    }

    if (currentSpeaker) {
      buffer.push(trimmed);
    }
  }

  flush();
  return lines;
}

function inferSpeakerFromContext(
  source: string,
  start: number,
  end: number
): string | null {
  const before = source.slice(Math.max(0, start - 120), start);
  const after = source.slice(end, Math.min(source.length, end + 120));

  const beforeVerbPattern = new RegExp(
    `([A-Z][a-z]+(?:\\s+[A-Z][a-z]+){0,2})\\s+(?:${SPEECH_VERB_PATTERN})\\b[^.?!\\n"]{0,40}$`,
    'i'
  );
  const afterVerbPattern = new RegExp(
    `^(?:\\s|,|-|—)*(?:${SPEECH_VERB_PATTERN})\\s+([A-Z][a-z]+(?:\\s+[A-Z][a-z]+){0,2})\\b`,
    'i'
  );
  const afterNamePattern = new RegExp(
    `^(?:\\s|,|-|—)*([A-Z][a-z]+(?:\\s+[A-Z][a-z]+){0,2})\\s+(?:${SPEECH_VERB_PATTERN})\\b`,
    'i'
  );

  const beforeMatch = before.match(beforeVerbPattern);
  if (beforeMatch?.[1]) return normalizeSpeaker(beforeMatch[1]);

  const afterVerbMatch = after.match(afterVerbPattern);
  if (afterVerbMatch?.[1]) return normalizeSpeaker(afterVerbMatch[1]);

  const afterNameMatch = after.match(afterNamePattern);
  if (afterNameMatch?.[1]) return normalizeSpeaker(afterNameMatch[1]);

  return null;
}

function parseQuotedDialogue(raw: string): ScriptLine[] {
  const source = normalizeText(raw);
  const quoteRegex = /"([^"\n]+)"/g;
  const matches = Array.from(source.matchAll(quoteRegex));
  if (!matches.length) return [];

  const lines: ScriptLine[] = [];
  let unknownCount = 0;

  for (const match of matches) {
    const text = match[1]?.replace(/\s+/g, ' ').trim();
    if (!text) continue;

    const start = match.index ?? 0;
    const end = start + match[0].length;
    const inferred = inferSpeakerFromContext(source, start, end);

    let speaker = inferred;
    if (!speaker) {
      unknownCount += 1;
      speaker = `Speaker ${((unknownCount - 1) % 2) + 1}`;
    }

    lines.push({
      speaker,
      text,
      emotionCode: 'NEU',
    });
  }

  return lines;
}

function parseNarrativeFallback(raw: string): ScriptLine[] {
  const text = normalizeText(raw)
    .replace(/\s+/g, ' ')
    .trim();
  if (!text) return [];

  const chunks = text
    .split(/(?<=[.!?])\s+/)
    .map((part) => part.trim())
    .filter(Boolean);

  return chunks.map((chunk) => ({
    speaker: 'Narrator',
    text: chunk,
    emotionCode: 'NEU',
  }));
}

function toStructuredScriptText(lines: ScriptLine[]): string {
  return lines.map((line) => `${line.speaker}: ${line.text}`).join('\n');
}

export function convertChunkToScript(raw: string): ChunkConversionResult {
  const normalized = normalizeText(raw).trim();
  if (!normalized) {
    return {
      lines: [],
      speakers: [],
      scriptText: '',
      error: 'Please paste some text first.',
    };
  }

  const cueLines = parseCueBlocks(normalized);
  let derived = cueLines;
  let note: string | undefined;

  if (!derived.length) {
    derived = parseQuotedDialogue(normalized);
    if (derived.length) {
      const unknowns = derived.filter((line) => /^Speaker \d+$/.test(line.speaker)).length;
      note = unknowns
        ? 'Some speaker names were inferred as Speaker 1 / Speaker 2. You can edit them before analysing.'
        : 'Dialogue was extracted from quoted speech. You can edit the converted script before analysing.';
    }
  } else {
    note = 'Dialogue was extracted from screenplay-style speaker blocks.';
  }

  if (!derived.length) {
    derived = parseNarrativeFallback(normalized);
    note = 'No clear dialogue pattern was found, so the text was split into Narrator lines. You can edit the script before analysing.';
  }

  const parsed = buildParsedScript(derived);
  return {
    ...parsed,
    scriptText: parsed.error ? '' : toStructuredScriptText(parsed.lines),
    note,
  };
}
