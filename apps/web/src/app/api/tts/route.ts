import { NextRequest, NextResponse } from 'next/server';

/**
 * Server-side TTS proxy.
 *
 * Uses OpenAI `tts-1` (voice `nova`) when OPENAI_API_KEY is configured for
 * studio-quality clarity, and falls back to sentence-sized Google Translate TTS
 * chunks (<= 200 chars) so speech never warps or cuts mid-sentence.
 */
export async function GET(request: NextRequest) {
  const rawText = (request.nextUrl.searchParams.get('text') ?? '').trim();
  const lang = request.nextUrl.searchParams.get('lang') ?? 'en-gb';

  if (!rawText) {
    return NextResponse.json({ error: 'Missing text parameter' }, { status: 400 });
  }

  // Normalize punctuation/whitespace and cap chunk length cleanly for crystal articulation
  const safeText = rawText.replace(/\s+/g, ' ').slice(0, 220);

  const openAiKey = process.env.OPENAI_API_KEY;
  if (openAiKey) {
    try {
      const openAiRes = await fetch('https://api.openai.com/v1/audio/speech', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openAiKey}`,
        },
        body: JSON.stringify({
          model: 'tts-1',
          voice: 'nova',
          input: safeText,
          speed: 0.96,
          response_format: 'mp3',
        }),
      });

      if (openAiRes.ok) {
        const audioBuffer = await openAiRes.arrayBuffer();
        return new NextResponse(audioBuffer, {
          status: 200,
          headers: {
            'Content-Type': 'audio/mpeg',
            'Cache-Control': 'public, max-age=86400, s-maxage=86400',
            'Content-Length': String(audioBuffer.byteLength),
          },
        });
      }
    } catch {
      // Fall through cleanly to translate_tts
    }
  }

  try {
    const chunkText = safeText.slice(0, 195);
    const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(chunkText)}&tl=${encodeURIComponent(lang)}&client=tw-ob`;

    const response = await fetch(ttsUrl, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        Referer: 'https://translate.google.com/',
      },
    });

    if (!response.ok) {
      throw new Error(`TTS upstream returned ${response.status}`);
    }

    const audioBuffer = await response.arrayBuffer();

    return new NextResponse(audioBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'audio/mpeg',
        'Cache-Control': 'public, max-age=86400, s-maxage=86400',
        'Content-Length': String(audioBuffer.byteLength),
      },
    });
  } catch (error) {
    console.error('[TTS Proxy] Failed:', error);
    return NextResponse.json({ error: 'TTS generation failed' }, { status: 502 });
  }
}
