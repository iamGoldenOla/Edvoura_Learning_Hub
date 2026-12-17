let activeAudio: HTMLAudioElement | null = null;
let playbackToken = 0;

/**
 * Splits long guidance passages into short, natural sentence/clause chunks (<= maxLen)
 * so both server TTS and browser Web Speech never stutter, buffer, or warp mid-sentence.
 */
function splitIntoSpeechChunks(rawText: string, maxLen = 155): string[] {
  const normalized = rawText
    .replace(/\b3D\b/g, '3 D')
    .replace(/\bVR\b/g, 'V R')
    .replace(/\bMathMotion\b/gi, 'Math Motion')
    .replace(/\bLexiCore\b/gi, 'Lexi Core')
    .replace(/\s+/g, ' ')
    .trim();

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

    // Break oversized sentence along natural pauses (commas/semicolons), else word boundaries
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
    utterance.rate = Math.min(1.02, Math.max(0.85, rate));
    utterance.pitch = 1.02;

    utterance.onend = () => {
      if (token !== playbackToken) return;
      window.setTimeout(() => speakAt(idx + 1), 65);
    };
    utterance.onerror = () => {
      if (token !== playbackToken) return;
      window.setTimeout(() => speakAt(idx + 1), 40);
    };

    try {
      synth.speak(utterance);
    } catch {
      onDone?.();
    }
  };

  // Ensure Chrome/Edge voice list is ready if triggered very early on load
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
}

/**
 * Stops any ongoing SpeechSynthesis utterance or fallback HTML5 audio playback.
 */
export function stopGuidanceAudio(): void {
  playbackToken += 1;
  if (typeof window === 'undefined') return;
  try {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // Ignore browser SpeechSynthesis errors in locked/headless contexts
  }
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.currentTime = 0;
    } catch {
      // Ignore audio element cleanup errors
    }
    activeAudio = null;
  }
}

/**
 * Speaks voice guidance sentence-by-sentence using crisp /api/tts audio
 * (with next-chunk preloading to eliminate pauses/garbling) and falls back
 * seamlessly to Web Speech API with explicit natural voice selection.
 */
export function speakGuidanceText(
  text: string,
  options?: { rate?: number; onDone?: () => void }
): void {
  if (typeof window === 'undefined' || !text.trim()) return;
  stopGuidanceAudio();

  const token = playbackToken;
  const rate = options?.rate ?? 0.96;
  const chunks = splitIntoSpeechChunks(text, 155);
  if (chunks.length === 0) {
    options?.onDone?.();
    return;
  }

  const chunkUrls = chunks.map(
    (c) => `/api/tts?text=${encodeURIComponent(c)}&lang=en-gb`
  );

  // Pre-warm first two chunks via Audio objects so transitions are smooth and gap-free
  const playServerChunk = (idx: number) => {
    if (token !== playbackToken) return;
    if (idx >= chunkUrls.length) {
      activeAudio = null;
      options?.onDone?.();
      return;
    }

    const audio = new Audio(chunkUrls[idx]);
    audio.playbackRate = Math.min(1.05, Math.max(0.9, rate));
    activeAudio = audio;

    // Preload next sentence chunk while this one speaks
    if (idx + 1 < chunkUrls.length) {
      const preload = new Audio(chunkUrls[idx + 1]);
      preload.preload = 'auto';
    }

    audio.onended = () => {
      if (token !== playbackToken) return;
      window.setTimeout(() => playServerChunk(idx + 1), 60);
    };

    audio.onerror = () => {
      if (token !== playbackToken) return;
      activeAudio = null;
      // Fallback remaining chunks cleanly to sentence-chunked Web Speech API
      speakChunksWithBrowserSpeech(chunks.slice(idx), token, rate, options?.onDone);
    };

    void audio.play().catch(() => {
      if (token !== playbackToken) return;
      activeAudio = null;
      speakChunksWithBrowserSpeech(chunks.slice(idx), token, rate, options?.onDone);
    });
  };

  playServerChunk(0);
}
