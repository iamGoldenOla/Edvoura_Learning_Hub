import { NextRequest, NextResponse } from 'next/server';
import { getAppViewer } from '@/lib/app-context';

export type ClassroomVideoItem = {
  videoId: string;
  title: string;
  channel: string;
  durationLabel: string;
};

const CURATED_VIDEO_BANK: Array<{ match: RegExp; videos: ClassroomVideoItem[] }> = [
  {
    match: /\bnouns?\b/i,
    videos: [
      {
        videoId: '8p5fA6cW3Q4',
        title: 'Nouns for Students — Person, Place, Animal, Thing & Idea',
        channel: 'Edvoura Curated Classroom',
        durationLabel: '4:15',
      },
      {
        videoId: 'kL1zU0hO6gM',
        title: 'Common and Proper Nouns Explained Clearly',
        channel: 'Grammar Foundations',
        durationLabel: '3:50',
      },
    ],
  },
  {
    match: /\bverbs?\b/i,
    videos: [
      {
        videoId: 'INECC7n_4-k',
        title: 'Action, Linking & Helping Verbs Lesson',
        channel: 'Grammar Foundations',
        durationLabel: '4:30',
      },
    ],
  },
  {
    match: /\b(fractions?|numerator|denominator)\b/i,
    videos: [
      {
        videoId: 'yT1W2g2i9t0',
        title: 'Understanding Fractions Visualized Step by Step',
        channel: 'MathMotion Lessons',
        durationLabel: '5:10',
      },
    ],
  },
  {
    match: /\bphotosynthesis\b/i,
    videos: [
      {
        videoId: 'UPBMG5EYydo',
        title: 'Photosynthesis Explained Simply for Students',
        channel: 'Science Classroom',
        durationLabel: '4:45',
      },
    ],
  },
];

async function searchYouTubeLive(query: string): Promise<ClassroomVideoItem[]> {
  const apiKey = process.env.YOUTUBE_API_KEY?.trim();
  if (apiKey) {
    try {
      const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoEmbeddable=true&safeSearch=strict&maxResults=4&q=${encodeURIComponent(`${query} lesson explained for students`)}&key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url);
      if (res.ok) {
        const json = (await res.json()) as {
          items?: Array<{
            id?: { videoId?: string };
            snippet?: { title?: string; channelTitle?: string };
          }>;
        };
        const mapped = (json.items || [])
          .filter((it) => it.id?.videoId && it.snippet?.title)
          .map((it) => ({
            videoId: it.id!.videoId!,
            title: it.snippet!.title!,
            channel: it.snippet!.channelTitle || 'YouTube Edu',
            durationLabel: 'Video Lesson',
          }));
        if (mapped.length > 0) return mapped;
      }
    } catch {
      // Continue to lightweight public search scrape fallback
    }
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3200);
    const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(`${query} educational lesson explained`)}`;
    const htmlRes = await fetch(searchUrl, {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    }).finally(() => clearTimeout(timer));

    if (!htmlRes.ok) return [];
    const html = await htmlRes.text();
    const marker = 'var ytInitialData = ';
    const startIdx = html.indexOf(marker);
    if (startIdx < 0) return [];
    const endIdx = html.indexOf(';</script>', startIdx);
    if (endIdx < 0) return [];

    const data = JSON.parse(html.slice(startIdx + marker.length, endIdx)) as {
      contents?: {
        twoColumnSearchResultsRenderer?: {
          primaryContents?: {
            sectionListRenderer?: {
              contents?: Array<{
                itemSectionRenderer?: {
                  contents?: Array<{
                    videoRenderer?: {
                      videoId?: string;
                      title?: { runs?: Array<{ text?: string }> };
                      ownerText?: { runs?: Array<{ text?: string }> };
                      lengthText?: { simpleText?: string };
                    };
                  }>;
                };
              }>;
            };
          };
        };
      };
    };

    const sections =
      data.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer?.contents || [];
    const out: ClassroomVideoItem[] = [];
    for (const sec of sections) {
      for (const item of sec.itemSectionRenderer?.contents || []) {
        const vr = item.videoRenderer;
        if (!vr?.videoId) continue;
        const title = vr.title?.runs?.map((r) => r.text).join('').trim();
        if (!title) continue;
        out.push({
          videoId: vr.videoId,
          title,
          channel: vr.ownerText?.runs?.[0]?.text || 'YouTube Lesson',
          durationLabel: vr.lengthText?.simpleText || 'Lesson',
        });
        if (out.length >= 4) return out;
      }
    }
    return out;
  } catch {
    return [];
  }
}

export async function POST(req: NextRequest) {
  const viewer = await getAppViewer();
  if (!viewer) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    topic?: string;
    subject?: string;
  };
  const topic = (body.topic || body.subject || 'English Grammar').trim();

  // Optional Python sidecar delegation
  const pyUrl = process.env.EDVOURA_PYTHON_TUTOR_URL;
  if (pyUrl) {
    try {
      const pyRes = await fetch(`${pyUrl.replace(/\/$/, '')}/edina/youtube-search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic, subject: body.subject || 'General Studies' }),
      });
      if (pyRes.ok) {
        const pyJson = (await pyRes.json()) as { videos?: ClassroomVideoItem[] };
        if (Array.isArray(pyJson.videos) && pyJson.videos.length > 0) {
          return NextResponse.json({ videos: pyJson.videos, source: 'python-youtube' });
        }
      }
    } catch {
      // Seamless continuation
    }
  }

  const liveVideos = await searchYouTubeLive(topic);
  if (liveVideos.length > 0) {
    return NextResponse.json({ videos: liveVideos, source: 'youtube-live' });
  }

  for (const entry of CURATED_VIDEO_BANK) {
    if (entry.match.test(topic)) {
      return NextResponse.json({ videos: entry.videos, source: 'curated-concept' });
    }
  }

  return NextResponse.json({
    videos: [],
    searchFallbackQuery: `${topic} explained clearly for students`,
    source: 'search-fallback',
  });
}
