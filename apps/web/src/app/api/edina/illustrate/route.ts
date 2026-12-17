import { NextRequest, NextResponse } from 'next/server';
import { getAppViewer } from '@/lib/app-context';
import {
  generateConceptIllustrationSvg,
  svgToDataUrl,
} from '@/lib/edina/conceptImageGenerator';

export async function POST(req: NextRequest) {
  const viewer = await getAppViewer();
  if (!viewer) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    topic?: string;
    concept?: string;
    slideTitle?: string;
    corePoint?: string;
    examples?: string[];
  };

  const topic = (body.topic || 'Concept Guide').trim();
  const concept = (body.concept || topic).trim();

  // Delegate to Python AI Tutor sidecar when available
  const pyUrl = process.env.EDVOURA_PYTHON_TUTOR_URL;
  if (pyUrl) {
    try {
      const pyRes = await fetch(`${pyUrl.replace(/\/$/, '')}/edina/illustrate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic,
          concept,
          slide_title: body.slideTitle || topic,
          core_point: body.corePoint || '',
          examples: body.examples || [],
        }),
      });
      if (pyRes.ok) {
        const pyJson = (await pyRes.json()) as { imageUrl?: string; svg?: string };
        if (pyJson.imageUrl) {
          return NextResponse.json({ imageUrl: pyJson.imageUrl, source: 'python-sidecar' });
        }
        if (pyJson.svg) {
          return NextResponse.json({ imageUrl: svgToDataUrl(pyJson.svg), source: 'python-sidecar' });
        }
      }
    } catch {
      // Seamless local SVG generator continuation
    }
  }

  const svg = generateConceptIllustrationSvg({
    topic,
    concept,
    slideTitle: body.slideTitle,
    corePoint: body.corePoint,
    examples: body.examples,
  });

  return NextResponse.json({
    imageUrl: svgToDataUrl(svg),
    source: 'edvoura-js-diagram',
  });
}
