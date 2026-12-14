import { NextRequest, NextResponse } from 'next/server';
import { getAppViewer } from '@/lib/app-context';

const FALLBACK_TURNS = [
  {
    explanation:
      'Break multi-step word problems into smaller chunks: identify what you know first, pick one operation at a time, then check your units.',
    question:
      'A Pod saves ₦1,200 and earns a 25% bonus from weekly challenges. What is the bonus amount?',
    choices: ['₦200', '₦300', '₦450'],
    correctIndex: 1,
  },
  {
    explanation:
      'Strong writing combines a clear topic sentence, one specific example, and a short summary line.',
    question:
      'Which choice gives the clearest opening topic sentence for a report on study habits?',
    choices: [
      'Afterwards we went home on the bus.',
      'Daily 15-minute recall practice strengthens memory far better than last-minute cramming.',
      'Blue pens are sold in packs of twelve.',
    ],
    correctIndex: 1,
  },
  {
    explanation:
      'In science experiments, changing only one variable at a time lets your Pod prove what actually caused the result.',
    question:
      'Why do scientists keep all other conditions identical when testing a single plant fertilizer?',
    choices: [
      'To ensure differences in growth come from the fertilizer itself',
      'To finish watering the plants faster',
      'To use fewer notebooks in class',
    ],
    correctIndex: 0,
  },
];

export async function POST(request: NextRequest) {
  const viewer = await getAppViewer();
  if (!viewer) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: { podId?: string; podName?: string; gradeLabel?: string; topic?: string } = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const podId = body.podId || `pod-${viewer.currentUser.userId}`;
  const podName = body.podName || 'Edvoura Study Pod';
  const gradeLabel = body.gradeLabel || 'Edvoura Grade';
  const topic = body.topic || 'Core Mastery';

  const pythonUrl = process.env.AI_TUTOR_SERVICE_URL?.trim();
  if (pythonUrl) {
    try {
      const upstream = await fetch(`${pythonUrl.replace(/\/$/, '')}/group-tutor/turn`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pod_id: podId,
          pod_name: podName,
          grade_label: gradeLabel,
          topic,
          question_seed: Math.floor(Date.now() / 60000),
        }),
        signal: AbortSignal.timeout(5000),
      });
      if (upstream.ok) {
        const json = await upstream.json();
        return NextResponse.json({ source: 'fastapi', ...json });
      }
    } catch {
      // Fall through cleanly to built-in Next.js synchronous fallback on serverless hosts
    }
  }

  const idx = Math.floor(Date.now() / 15000) % FALLBACK_TURNS.length;
  const pick = FALLBACK_TURNS[idx];
  return NextResponse.json({
    source: 'edvoura-builtin',
    podId,
    podName,
    gradeLabel,
    ...pick,
  });
}
