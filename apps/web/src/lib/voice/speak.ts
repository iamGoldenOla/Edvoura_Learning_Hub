let activeAudio: HTMLAudioElement | null = null;
let activeObjectUrl: string | null = null;
let playbackToken = 0;

/**
 * Converts formatted lesson text into clean, natural classroom speech
 * so symbols, numbers, fractions, and phonics sounds read smoothly without
 * awkward punctuation words or mid-sentence stumbles.
 */
export function formatTextForNaturalSpeech(rawText: string): string {
  return rawText
    .replace(/[*#_~`]+/g, ' ')
    // Currency & common math/curriculum notations
    .replace(/₦\s*([\d,]+)/g, (_, n: string) => `${n.replace(/,/g, '')} naira`)
    .replace(/\b1\/2\b/g, 'one half')
    .replace(/\b1\/4\b/g, 'one quarter')
    .replace(/\b3\/4\b/g, 'three quarters')
    .replace(/\b(\d+)\/(\d+)\b/g, '$1 over $2')
    .replace(/\s*=\s*/g, ' equals ')
    .replace(/\s*\+\s*/g, ' plus ')
    .replace(/\s*−\s*/g, ' minus ')
    .replace(/\s*×\s*/g, ' times ')
    // Phonics notation e.g. "M (mmm)" -> "M, sounds like mmm,"
    .replace(/\b([A-Za-z])\s*\(([A-Za-z]+)\)/g, '$1, sounds like $2,')
    // Arrows, bullets & numbered list markers -> spoken transitions
    .replace(/[•·▸✦→➔]+/g, ', ')
    .replace(/(^|\n)\s*1\.\s+/g, '$1First, ')
    .replace(/(^|\n)\s*2\.\s+/g, '$1Second, ')
    .replace(/(^|\n)\s*3\.\s+/g, '$1Third, ')
    .replace(/(^|\n)\s*4\.\s+/g, '$1Finally, ')
    // Acronyms & Edvoura terms
    .replace(/\b3D\b/g, '3 D')
    .replace(/\bVR\b/g, 'virtual reality')
    .replace(/\bMathMotion\b/gi, 'Math Motion')
    .replace(/\bLexiCore\b/gi, 'Lexi Core')
    .replace(/\bWAEC\b/g, 'W A E C')
    .replace(/\bIGCSE\b/g, 'I G C S E')
    // Collapse whitespace & tidy punctuation pauses
    .replace(/\s*,\s*,+/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Splits normalized speech into short, single-breath phrases (<= maxLen)
 * so every clause plays fluently without Web Speech timeout or TTS warping.
 */
function splitIntoSpeechChunks(rawText: string, maxLen = 125): string[] {
  const normalized = formatTextForNaturalSpeech(rawText);
  if (!normalized) return [];

  const sentences = normalized
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  for (const sentence of sentences) {
    if (sentence.length <= maxLen) {
      chunks.push(sentence);
      continue;
    }

    const clauses = sentence.split(/(?<=[,;:])\s+/);
    let buffer = '';
    for (const clause of clauses) {
      const candidate = buffer ? `${buffer} ${clause}` : clause;
      if (candidate.length <= maxLen) {
        buffer = candidate;
      } else {
        if (buffer) {
          chunks.push(buffer);
          buffer = '';
        }
        if (clause.length <= maxLen) {
          buffer = clause;
        } else {
          const words = clause.split(/\s+/);
          for (const word of words) {
            const next = buffer ? `${buffer} ${word}` : word;
            if (next.length <= maxLen) {
              buffer = next;
            } else {
              if (buffer) chunks.push(buffer);
              buffer = word;
            }
          }
        }
      }
    }
    if (buffer) chunks.push(buffer);
  }

  return chunks;
}

const PREFERRED_VOICE_PATTERNS = [
  /Aria Online/i,
  /Libby Online/i,
  /Sonia Online/i,
  /Jenny Online/i,
  /Google UK English Female/i,
  /Google US English/i,
  /Natural.*English/i,
  /Samantha/i,
  /Victoria/i,
  /Microsoft Zira/i,
];

function pickClearFemaleEnglishVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const english = voices.filter((v) => /^en(-|_|$)/i.test(v.lang));
  if (english.length === 0) return null;

  for (const pattern of PREFERRED_VOICE_PATTERNS) {
    const match = english.find((v) => pattern.test(v.name));
    if (match) return match;
  }
  return english.find((v) => /female/i.test(v.name)) || english[0];
}

function speakChunksWithBrowserSpeech(
  chunks: string[],
  token: number,
  rate: number,
  onDone?: () => void
): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onDone?.();
    return;
  }

  const synth = window.speechSynthesis;
  const voice = pickClearFemaleEnglishVoice(synth.getVoices());

  const speakAt = (idx: number) => {
    if (token !== playbackToken) return;
    if (idx >= chunks.length) {
      onDone?.();
      return;
    }

    const utterance = new SpeechSynthesisUtterance(chunks[idx]);
    utterance.lang = voice?.lang || 'en-GB';
    if (voice) utterance.voice = voice;
    utterance.rate = Math.min(1.0, Math.max(0.84, rate));
    utterance.pitch = 1.02;

    utterance.onend = () => {
      if (token !== playbackToken) return;
      window.setTimeout(() => speakAt(idx + 1), 90);
    };
    utterance.onerror = () => {
      if (token !== playbackToken) return;
      window.setTimeout(() => speakAt(idx + 1), 60);
    };

    try {
      synth.speak(utterance);
    } catch {
      onDone?.();
    }
  };

  // Allow 35ms settle after cancel() so Chromium never clips opening syllables
  window.setTimeout(() => {
    if (token !== playbackToken) return;
    if (synth.getVoices().length === 0) {
      let started = false;
      const startOnce = () => {
        if (started || token !== playbackToken) return;
        started = true;
        speakAt(0);
      };
      synth.onvoiceschanged = startOnce;
      window.setTimeout(startOnce, 180);
    } else {
      speakAt(0);
    }
  }, 35);
}

/**
 * Stops any ongoing SpeechSynthesis utterance or HTML5 audio playback cleanly.
 */
export function stopGuidanceAudio(): void {
  playbackToken += 1;
  if (typeof window === 'undefined') return;
  try {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // Ignore browser SpeechSynthesis errors
  }
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.currentTime = 0;
    } catch {
      // Ignore cleanup errors
    }
    activeAudio = null;
  }
  if (activeObjectUrl) {
    try {
      URL.revokeObjectURL(activeObjectUrl);
    } catch {
      // Ignore URL cleanup
    }
    activeObjectUrl = null;
  }
}

async function fetchTtsBlobUrl(chunk: string): Promise<string | null> {
  try {
    const res = await fetch(`/api/tts?text=${encodeURIComponent(chunk)}&lang=en-gb`);
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('audio')) return null;
    const blob = await res.blob();
    if (blob.size < 200) return null;
    return URL.createObjectURL(blob);
  } catch {
    return null;
  }
}

/**
 * Speaks voice guidance sentence-by-sentence via verified /api/tts MP3 blobs
 * (pre-fetching the next chunk for seamless transitions), with automatic fallback
 * to natural-voiced Web Speech API if offline or blocked.
 */
export function speakGuidanceText(
  text: string,
  options?: { rate?: number; onDone?: () => void }
): void {
  if (typeof window === 'undefined' || !text.trim()) return;
  stopGuidanceAudio();

  const token = playbackToken;
  const rate = options?.rate ?? 0.94;
  const chunks = splitIntoSpeechChunks(text, 125);
  if (chunks.length === 0) {
    options?.onDone?.();
    return;
  }

  const blobPromises = new Map<number, Promise<string | null>>();
  const getChunkBlob = (idx: number) => {
    if (!blobPromises.has(idx)) {
      blobPromises.set(idx, fetchTtsBlobUrl(chunks[idx]));
    }
    return blobPromises.get(idx)!;
  };

  const playServerChunk = async (idx: number) => {
    if (token !== playbackToken) return;
    if (idx >= chunks.length) {
      activeAudio = null;
      options?.onDone?.();
      return;
    }

    // Prefetch upcoming sentence while current chunk loads/plays
    if (idx + 1 < chunks.length) {
      void getChunkBlob(idx + 1);
    }

    const blobUrl = await getChunkBlob(idx);
    if (token !== playbackToken) {
      if (blobUrl) URL.revokeObjectURL(blobUrl);
      return;
    }

    if (!blobUrl) {
      speakChunksWithBrowserSpeech(chunks.slice(idx), token, rate, options?.onDone);
      return;
    }

    const audio = new Audio(blobUrl);
    audio.playbackRate = Math.min(1.02, Math.max(0.88, rate));
    activeAudio = audio;
    activeObjectUrl = blobUrl;

    const cleanupCurrent = () => {
      if (activeObjectUrl === blobUrl) {
        URL.revokeObjectURL(blobUrl);
        activeObjectUrl = null;
      } else {
        URL.revokeObjectURL(blobUrl);
      }
    };

    audio.onended = () => {
      cleanupCurrent();
      if (token !== playbackToken) return;
      window.setTimeout(() => void playServerChunk(idx + 1), 85);
    };

    audio.onerror = () => {
      cleanupCurrent();
      if (token !== playbackToken) return;
      activeAudio = null;
      speakChunksWithBrowserSpeech(chunks.slice(idx), token, rate, options?.onDone);
    };

    try {
      await audio.play();
    } catch {
      cleanupCurrent();
      if (token !== playbackToken) return;
      activeAudio = null;
      speakChunksWithBrowserSpeech(chunks.slice(idx), token, rate, options?.onDone);
    }
  };

  void playServerChunk(0);
}
