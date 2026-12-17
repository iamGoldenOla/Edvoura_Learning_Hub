import { NextRequest, NextResponse } from 'next/server';
import { getAppViewer } from '@/lib/app-context';
import { extractJsonPayload, generateDirectTextWithFallback } from '@/lib/ai/orchestrator';
import {
  buildCuratedVirtualLesson,
  type SlideQuizQuestion,
} from '@/lib/edina/virtualLessonEngine';

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

function parseTimedTextPayload(raw: string): string {
  if (!raw) return '';
  const stripped = raw
    .replace(/<head>[\s\S]*?<\/head>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');
  return decodeXmlEntities(stripped).replace(/\s+/g, ' ').trim();
}

async function fetchYouTubeTranscript(videoId: string): Promise<string | null> {
  if (!videoId || !/^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  try {
    // Primary: YouTube InnerTube ANDROID player endpoint exposes full timedtext XML (format="3")
    const playerRes = await fetch('https://www.youtube.com/youtubei/v1/player', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'com.google.android.youtube/20.10.38 (Linux; U; Android 11) gzip',
      },
      body: JSON.stringify({
        videoId,
        context: { client: { clientName: 'ANDROID', clientVersion: '20.10.38' } },
      }),
    });
    if (playerRes.ok) {
      const pJson = (await playerRes.json().catch(() => ({}))) as {
        captions?: {
          playerCaptionsTracklistRenderer?: {
            captionTracks?: Array<{ baseUrl?: string; languageCode?: string }>;
          };
        };
      };
      const tracks = pJson.captions?.playerCaptionsTracklistRenderer?.captionTracks || [];
      const enTrack =
        tracks.find((t) => /^en/i.test(t.languageCode || '')) || tracks[0];
      if (enTrack?.baseUrl) {
        const capRes = await fetch(enTrack.baseUrl, {
          signal: controller.signal,
          headers: {
            'User-Agent': 'com.google.android.youtube/20.10.38 (Linux; U; Android 11) gzip',
          },
        });
        if (capRes.ok) {
          const parsed = parseTimedTextPayload(await capRes.text());
          if (parsed.length > 30) return parsed.slice(0, 3600);
        }
      }
    }

    // Secondary fallback: watch HTML captionTracks
    const res = await fetch(`https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`, {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });
    if (!res.ok) return null;
    const html = await res.text();
    const match = html.match(/"captionTracks":(\[[^\]]+\])/);
    if (!match?.[1]) return null;

    const tracks = JSON.parse(match[1]) as Array<{ baseUrl?: string; languageCode?: string }>;
    const enTrack =
      tracks.find((t) => /^en/i.test(t.languageCode || '')) || tracks[0];
    if (!enTrack?.baseUrl) return null;

    const capRes = await fetch(enTrack.baseUrl, { signal: controller.signal });
    if (!capRes.ok) return null;
    const parsed = parseTimedTextPayload(await capRes.text());
    return parsed ? parsed.slice(0, 3600) : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(req: NextRequest) {
  const viewer = await getAppViewer();
  if (!viewer) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    videoId?: string;
    videoTitle?: string;
    videoChannel?: string;
    topic?: string;
    subject?: string;
    gradeLevel?: string;
  };

  const videoId = (body.videoId || '').trim();
  const videoTitle = (body.videoTitle || body.topic || 'Concept Video').trim();
  const topic = (body.topic || videoTitle).trim();
  const subject = (body.subject || 'General Studies').trim();
  const gradeLevel = (body.gradeLevel || 'Grade 5').trim();

  // Extract actual transcript from the YouTube video watched
  let transcript = await fetchYouTubeTranscript(videoId);

  // Delegate optionally to Python tutor sidecar if configured
  const pyUrl = process.env.EDVOURA_PYTHON_TUTOR_URL;
  if (pyUrl && !transcript) {
    try {
      const pyRes = await fetch(`${pyUrl.replace(/\/$/, '')}/edina/video-quiz`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          video_id: videoId,
          video_title: videoTitle,
          topic,
          subject,
        }),
      });
      if (pyRes.ok) {
        const pyJson = (await pyRes.json()) as {
          questions?: SlideQuizQuestion[];
          hasTranscript?: boolean;
          transcriptExcerpt?: string;
        };
        if (Array.isArray(pyJson.questions) && pyJson.questions.length >= 2) {
          return NextResponse.json({
            questions: pyJson.questions,
            transcriptUsed: Boolean(pyJson.hasTranscript),
          });
        }
        if (typeof pyJson.transcriptExcerpt === 'string' && pyJson.transcriptExcerpt.trim()) {
          transcript = pyJson.transcriptExcerpt.trim().slice(0, 3600);
        }
      }
    } catch {
      // Seamless continuation to Brewkeg/OpenRouter/Gemini + fallback
    }
  }

  const aiAttempt = await generateDirectTextWithFallback({
    systemPrompt: `You are Tutor Edina checking student understanding right after they watched a video lesson. Return ONLY a JSON array of 4 multiple-choice questions strictly grounded in what the video taught (no markdown code fences):
[
  {
    "question": "Clear question referencing what was explained or shown in the video",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctIndex": 0,
    "explanation": "Warm explanation reinforcing the key video takeaway"
  }
]`,
    userPrompt: `Grade: ${gradeLevel}\nSubject: ${subject}\nLesson Topic: ${topic}\nVideo Title: ${videoTitle}\n${
      transcript
        ? `Video Transcript Excerpt:\n${transcript}`
        : `No captions exposed — create 4 video-anchored comprehension questions testing the exact principles demonstrated in "${videoTitle}".`
    }`,
    temperature: 0.35,
  }).catch(() => ({ success: false as const, text: '' }));

  if (aiAttempt.success && aiAttempt.text) {
    try {
      const parsed = extractJsonPayload(aiAttempt.text);
      if (Array.isArray(parsed) && parsed.length >= 2) {
        const sanitized: SlideQuizQuestion[] = parsed
          .filter(
            (q: unknown): q is SlideQuizQuestion =>
              Boolean(
                q &&
                  typeof q === 'object' &&
                  typeof (q as SlideQuizQuestion).question === 'string' &&
                  Array.isArray((q as SlideQuizQuestion).options) &&
                  (q as SlideQuizQuestion).options.length >= 2
              )
          )
          .slice(0, 5);
        if (sanitized.length >= 2) {
          return NextResponse.json({
            questions: sanitized,
            transcriptUsed: Boolean(transcript),
          });
        }
      }
    } catch {
      // Fall cleanly through
    }
  }

  // Grounded fallback combining video title + lesson checkpoints
  const fallbackLesson = buildCuratedVirtualLesson({
    question: topic,
    subject,
    gradeLevel,
  });

  const videoAnchoredQuestions: SlideQuizQuestion[] = [
    {
      question: `In the video "${videoTitle}", what core idea about ${fallbackLesson.cleanConcept} is highlighted first?`,
      options: [
        fallbackLesson.slides[0]?.corePoint || `${fallbackLesson.cleanConcept} has a clear core meaning and real-life examples`,
        'Skip all worked examples and guess answers',
        'Avoid checking definitions or patterns',
      ],
      correctIndex: 0,
      explanation: `Right! The video centers on ${fallbackLesson.slides[0]?.corePoint || fallbackLesson.cleanConcept}`,
    },
    ...fallbackLesson.slideQuizQuestions.slice(0, 3),
  ];

  return NextResponse.json({
    questions: videoAnchoredQuestions,
    transcriptUsed: Boolean(transcript),
  });
}
