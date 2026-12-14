let activeAudio: HTMLAudioElement | null = null;

/**
 * Stops any ongoing SpeechSynthesis utterance or fallback HTML5 audio playback.
 */
export function stopGuidanceAudio(): void {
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
 * Speaks short voice guidance cleanly using browser Web Speech API with
 * automatic fallback to Edvoura's /api/tts server proxy.
 */
export function speakGuidanceText(
  text: string,
  options?: { rate?: number; onDone?: () => void }
): void {
  if (typeof window === 'undefined' || !text.trim()) return;
  stopGuidanceAudio();

  const rate = options?.rate ?? 0.92;

  try {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-GB';
      utterance.rate = rate;
      utterance.pitch = 1;
      if (options?.onDone) {
        utterance.onend = () => options.onDone?.();
      }
      window.speechSynthesis.speak(utterance);
      return;
    }
  } catch {
    // Fall through to server /api/tts proxy
  }

  try {
    const audio = new Audio(`/api/tts?text=${encodeURIComponent(text.slice(0, 450))}&lang=en-gb`);
    activeAudio = audio;
    if (options?.onDone) {
      audio.onended = () => options.onDone?.();
    }
    void audio.play().catch(() => {
      options?.onDone?.();
    });
  } catch {
    options?.onDone?.();
  }
}
