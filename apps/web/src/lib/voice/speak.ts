let activeAudio: HTMLAudioElement | null = null;
let activeObjectUrl: string | null = null;
let activeProgressTimer: number | null = null;
let playbackToken = 0;
let instantBrowserSpeechOnly = false;

/**
 * Converts formatted lesson text into clean, natural classroom speech
 * so symbols, numbers, fractions, and phonics sounds read smoothly without
 * awkward punctuation words or mid-sentence stumbles.
 */
export function formatTextForNaturalSpeech(rawText: string): string {
  return rawText
    .replace(/[*#_~`]+/g, ' ')
    .replace(/₦\s*([\d,]+)/g, (_, n: string) => `${n.replace(/,/g, '')} naira`)
    .replace(/\b1\/2\b/g, 'one half')
    .replace(/\b1\/4\b/g, 'one quarter')
    .replace(/\b3\/4\b/g, 'three quarters')
    .replace(/\b(\d+)\/(\d+)\b/g, '$1 over $2')
    .replace(/\s*=\s*/g, ' equals ')
    .replace(/\s*\+\s*/g, ' plus ')
    .replace(/\s*−\s*/g, ' minus ')
    .replace(/\s*×\s*/g, ' times ')
    .replace(/\b([A-Za-z])\s*\(([A-Za-z]+)\)/g, '$1, sounds like $2,')
    .replace(/[•·▸✦→➔]+/g, ', ')
    .replace(/(^|\n)\s*1\.\s+/g, '$1First, ')
    .replace(/(^|\n)\s*2\.\s+/g, '$1Second, ')
    .replace(/(^|\n)\s*3\.\s+/g, '$1Third, ')
    .replace(/(^|\n)\s*4\.\s+/g, '$1Finally, ')
    .replace(/\b3D\b/g, '3 D')
    .replace(/\bVR\b/g, 'virtual reality')
    .replace(/\bMathMotion\b/gi, 'Math Motion')
    .replace(/\bLexiCore\b/gi, 'Lexi Core')
    .replace(/\bWAEC\b/g, 'W A E C')
    .replace(/\bIGCSE\b/g, 'I G C S E')
    .replace(/\s*,\s*,+/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
}

function splitIntoSpeechChunks(rawText: string, maxLen = 190): string[] {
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

const FEMALE_VOICE_PATTERNS = [
  /Sonia Online.*Natural/i,
  /Aria Online.*Natural/i,
  /Libby Online.*Natural/i,
  /Jenny Online.*Natural/i,
  /Ava Online.*Natural/i,
  /Emma Online.*Natural/i,
  /Natural.*(Sonia|Aria|Libby|Jenny|Ava|Emma|Maisie|Hazel)/i,
  /Google UK English Female/i,
  /Google US English/i,
  /Samantha/i,
  /Victoria/i,
  /Microsoft Hazel/i,
  /Microsoft Zira/i,
];

const MALE_VOICE_PATTERNS = [
  /Ryan Online.*Natural/i,
  /Andrew Online.*Natural/i,
  /Brian Online.*Natural/i,
  /Christopher Online.*Natural/i,
  /Guy Online.*Natural/i,
  /Natural.*(Ryan|Andrew|Brian|Christopher|Guy|Steffan|Thomas)/i,
  /Google UK English Male/i,
  /Daniel/i,
  /Microsoft George/i,
  /Microsoft David/i,
  /Alex/i,
];

function pickVoiceForSpeaker(
  voices: SpeechSynthesisVoice[],
  speaker: 'edina' | 'eddy'
): SpeechSynthesisVoice | null {
  const english = voices.filter((v) => /^en(-|_|$)/i.test(v.lang));
  if (english.length === 0) return null;

  const patterns = speaker === 'eddy' ? MALE_VOICE_PATTERNS : FEMALE_VOICE_PATTERNS;
  for (const pattern of patterns) {
    const match = english.find((v) => pattern.test(v.name));
    if (match) return match;
  }
  if (speaker === 'eddy') {
    const edinaMatch = pickVoiceForSpeakerByExclude(english, 'edina');
    return (
      english.find((v) => /\b(male|ryan|guy|daniel|david|george|andrew|brian|christopher)\b/i.test(v.name) && v.name !== edinaMatch?.name) ||
      english.find((v) => v.name !== edinaMatch?.name) ||
      english[0]
    );
  }
  return english.find((v) => /female|zira|hazel|sonia|aria|jenny|libby|samantha/i.test(v.name)) || english[0];
}

function pickVoiceForSpeakerByExclude(
  english: SpeechSynthesisVoice[],
  speaker: 'edina'
): SpeechSynthesisVoice | null {
  for (const pattern of FEMALE_VOICE_PATTERNS) {
    const match = english.find((v) => pattern.test(v.name));
    if (match) return match;
  }
  return english[0] || null;
}

function speakChunksWithBrowserSpeech(
  chunks: string[],
  token: number,
  rate: number,
  voiceRole: 'edina' | 'eddy',
  onDone?: () => void,
  onProgress?: (wordIndex: number, totalWords: number) => void,
  totalWordsCount = 0
): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onDone?.();
    return;
  }

  const synth = window.speechSynthesis;
  const voice = pickVoiceForSpeaker(synth.getVoices(), voiceRole);
  const chunkWordCounts = chunks.map((c) => c.trim().split(/\s+/).filter(Boolean).length);
  const resolvedTotal =
    totalWordsCount > 0 ? totalWordsCount : chunkWordCounts.reduce((a, b) => a + b, 0);

  const speakAt = (idx: number, priorWords: number) => {
    if (activeProgressTimer !== null) {
      window.clearInterval(activeProgressTimer);
      activeProgressTimer = null;
    }
    if (token !== playbackToken) return;
    if (idx >= chunks.length) {
      if (resolvedTotal > 0) onProgress?.(resolvedTotal, resolvedTotal);
      onDone?.();
      return;
    }

    const chunkText = chunks[idx];
    const wordsInChunk = Math.max(1, chunkWordCounts[idx] || 1);
    const utterance = new SpeechSynthesisUtterance(chunkText);
    utterance.lang = voice?.lang || 'en-GB';
    if (voice) utterance.voice = voice;
    const baseRate = Math.min(1.55, Math.max(0.84, rate));
    utterance.rate = voiceRole === 'eddy' ? Math.min(1.55, baseRate * 1.03) : baseRate * 0.98;
    utterance.pitch = voiceRole === 'eddy' ? 0.94 : 1.05;

    let sawBoundary = false;
    let currentChunkWord = 0;
    onProgress?.(priorWords, resolvedTotal);

    utterance.onboundary = (ev: SpeechSynthesisEvent) => {
      if (token !== playbackToken) return;
      if (ev.name === 'word' || typeof ev.charIndex === 'number') {
        sawBoundary = true;
        const prefix = chunkText.slice(0, Math.max(0, ev.charIndex + 1));
        const wordsSpoken = prefix.trim() ? prefix.trim().split(/\s+/).length : 1;
        onProgress?.(priorWords + Math.min(wordsInChunk, wordsSpoken), resolvedTotal);
      }
    };

    const msPerWord = Math.max(190, Math.round(350 / Math.max(0.8, rate)));
    activeProgressTimer = window.setInterval(() => {
      if (token !== playbackToken) {
        if (activeProgressTimer !== null) {
          window.clearInterval(activeProgressTimer);
          activeProgressTimer = null;
        }
        return;
      }
      if (!sawBoundary && currentChunkWord < wordsInChunk) {
        currentChunkWord += 1;
        onProgress?.(priorWords + currentChunkWord, resolvedTotal);
      }
    }, msPerWord);

    utterance.onend = () => {
      if (activeProgressTimer !== null) {
        window.clearInterval(activeProgressTimer);
        activeProgressTimer = null;
      }
      if (token !== playbackToken) return;
      speakAt(idx + 1, priorWords + wordsInChunk);
    };
    utterance.onerror = () => {
      if (activeProgressTimer !== null) {
        window.clearInterval(activeProgressTimer);
        activeProgressTimer = null;
      }
      if (token !== playbackToken) return;
      speakAt(idx + 1, priorWords + wordsInChunk);
    };

    try {
      synth.speak(utterance);
    } catch {
      onDone?.();
    }
  };

  window.setTimeout(() => {
    if (token !== playbackToken) return;
    if (synth.getVoices().length === 0) {
      let started = false;
      const startOnce = () => {
        if (started || token !== playbackToken) return;
        started = true;
        speakAt(0, 0);
      };
      synth.onvoiceschanged = startOnce;
      window.setTimeout(startOnce, 90);
    } else {
      speakAt(0, 0);
    }
  }, 15);
}

/**
 * Stops any ongoing SpeechSynthesis utterance or HTML5 audio playback cleanly.
 */
export function stopGuidanceAudio(): void {
  playbackToken += 1;
  if (typeof window === 'undefined') return;
  if (activeProgressTimer !== null) {
    window.clearInterval(activeProgressTimer);
    activeProgressTimer = null;
  }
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

async function fetchTtsBlobUrl(
  chunk: string,
  voiceRole: 'edina' | 'eddy'
): Promise<string | null> {
  if (instantBrowserSpeechOnly) return null;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 1600);
  try {
    const res = await fetch(
      `/api/tts?text=${encodeURIComponent(chunk)}&lang=en-gb&voice=${voiceRole}&prefer=openai`,
      { signal: controller.signal }
    );
    if (res.status === 204 || !res.ok) {
      instantBrowserSpeechOnly = true;
      return null;
    }
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('audio')) {
      instantBrowserSpeechOnly = true;
      return null;
    }
    const blob = await res.blob();
    if (blob.size < 200) return null;
    return URL.createObjectURL(blob);
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

/**
 * Speaks voice guidance immediately using low-latency studio MP3 blobs (when OpenAI TTS is live)
 * or instantaneous natural browser voices with zero multi-second inter-sentence gaps.
 */
export function speakGuidanceText(
  text: string,
  options?: {
    rate?: number;
    voiceRole?: 'edina' | 'eddy';
    onDone?: () => void;
    onProgress?: (wordIndex: number, totalWords: number) => void;
  }
): void {
  if (typeof window === 'undefined' || !text.trim()) return;
  stopGuidanceAudio();

  const token = playbackToken;
  const rate = options?.rate ?? 1.0;
  const voiceRole = options?.voiceRole ?? 'edina';
  const onProgress = options?.onProgress;
  const chunks = splitIntoSpeechChunks(text, 190);
  const totalWords = chunks.reduce(
    (sum, c) => sum + c.trim().split(/\s+/).filter(Boolean).length,
    0
  );
  if (chunks.length === 0) {
    options?.onDone?.();
    return;
  }

  if (instantBrowserSpeechOnly) {
    speakChunksWithBrowserSpeech(chunks, token, rate, voiceRole, options?.onDone, onProgress, totalWords);
    return;
  }

  const blobPromises = new Map<number, Promise<string | null>>();
  const getChunkBlob = (idx: number) => {
    if (!blobPromises.has(idx)) {
      blobPromises.set(idx, fetchTtsBlobUrl(chunks[idx], voiceRole));
    }
    return blobPromises.get(idx)!;
  };

  // Pre-fetch upcoming chunks immediately in parallel
  chunks.slice(0, 3).forEach((_, i) => {
    void getChunkBlob(i);
  });

  const playServerChunk = async (idx: number, priorWords = 0) => {
    if (token !== playbackToken) return;
    if (idx >= chunks.length) {
      activeAudio = null;
      if (totalWords > 0) onProgress?.(totalWords, totalWords);
      options?.onDone?.();
      return;
    }

    if (idx + 2 < chunks.length) {
      void getChunkBlob(idx + 2);
    }

    const blobUrl = await getChunkBlob(idx);
    if (token !== playbackToken) {
      if (blobUrl) URL.revokeObjectURL(blobUrl);
      return;
    }

    const wordsInChunk = Math.max(1, chunks[idx].trim().split(/\s+/).filter(Boolean).length);
    if (!blobUrl) {
      speakChunksWithBrowserSpeech(
        chunks.slice(idx),
        token,
        rate,
        voiceRole,
        options?.onDone,
        onProgress,
        totalWords
      );
      return;
    }

    const audio = new Audio(blobUrl);
    audio.playbackRate = Math.min(1.5, Math.max(0.85, rate));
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

    audio.ontimeupdate = () => {
      if (token !== playbackToken || !audio.duration || !Number.isFinite(audio.duration)) return;
      const frac = Math.min(1, Math.max(0, audio.currentTime / audio.duration));
      onProgress?.(priorWords + Math.round(frac * wordsInChunk), totalWords);
    };

    audio.onended = () => {
      cleanupCurrent();
      if (token !== playbackToken) return;
      void playServerChunk(idx + 1, priorWords + wordsInChunk);
    };

    audio.onerror = () => {
      cleanupCurrent();
      if (token !== playbackToken) return;
      activeAudio = null;
      speakChunksWithBrowserSpeech(
        chunks.slice(idx),
        token,
        rate,
        voiceRole,
        options?.onDone,
        onProgress,
        totalWords
      );
    };

    try {
      await audio.play();
    } catch {
      cleanupCurrent();
      if (token !== playbackToken) return;
      activeAudio = null;
      speakChunksWithBrowserSpeech(
        chunks.slice(idx),
        token,
        rate,
        voiceRole,
        options?.onDone,
        onProgress,
        totalWords
      );
    }
  };

  void playServerChunk(0, 0);
}
