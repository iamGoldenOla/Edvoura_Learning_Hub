'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Captions,
  Headphones,
  HelpCircle,
  Mic,
  MicOff,
  Play,
  Podcast,
  Radio,
  Send,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { TUTOR_EDINA_AVATAR } from '@/lib/avatars';
import { speakGuidanceText, stopGuidanceAudio } from '@/lib/voice/speak';
import { useSpeechInput } from '@/lib/voice/useSpeechInput';
import type { PodcastTurnRecord } from '@/lib/edina/podcastOrchestrator';

const EDDY_AVATAR_SRC = '/images/avatars/avatar-mentor-tech.jpg';

interface SavedPodcastReplay {
  id: string;
  subject: string;
  topic: string;
  cohort_type: string;
  turns: PodcastTurnRecord[];
  created_at: string;
}

interface EdinaPodcastStageProps {
  studentName: string;
  gradeLevelName: string;
  initialSubject?: string;
  initialTopic?: string;
}

export default function EdinaPodcastStage({
  studentName,
  gradeLevelName,
  initialSubject = 'Mathematics',
  initialTopic = 'Fractions and Equivalent Parts',
}: EdinaPodcastStageProps) {
  const firstName = studentName.trim().split(' ')[0] || 'Scholar';
  const [subject, setSubject] = useState(initialSubject);
  const [topic, setTopic] = useState(initialTopic);
  const [podcastSessionId, setPodcastSessionId] = useState<string | null>(null);
  const [cohortType, setCohortType] = useState<'minor' | 'adult'>('minor');
  const [turns, setTurns] = useState<PodcastTurnRecord[]>([]);
  const [replays, setReplays] = useState<SavedPodcastReplay[]>([]);

  const [loading, setLoading] = useState(false);
  const [eddyPending, setEddyPending] = useState(false);
  const [learnerInput, setLearnerInput] = useState('');
  const [activeSpeaker, setActiveSpeaker] = useState<'edina' | 'eddy' | null>(null);
  const [liveCaption, setLiveCaption] = useState('Start a Live Podcast Class to listen to Tutor Edina & Eddy.');
  const [audioOnlyMode, setAudioOnlyMode] = useState(false);
  const [showCaptions, setShowCaptions] = useState(true);
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const speech = useSpeechInput((transcript) => {
    setLearnerInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
  });

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch('/api/edina/podcast');
        if (res.ok) {
          const data = await res.json();
          setCohortType(data.cohortType === 'adult' ? 'adult' : 'minor');
          setReplays(Array.isArray(data.sessions) ? data.sessions : []);
        }
      } catch {
        // Ignore initial load error
      }
    })();
    return () => stopGuidanceAudio();
  }, []);

  const speakTurn = useCallback(
    (speaker: 'edina' | 'eddy', text: string, onDone?: () => void) => {
      setActiveSpeaker(speaker);
      setLiveCaption(text);
      if (voiceMuted) {
        onDone?.();
        return;
      }
      speakGuidanceText(text, {
        voiceRole: speaker,
        rate: 0.98,
        onDone: () => {
          setActiveSpeaker(null);
          onDone?.();
        },
      });
    },
    [voiceMuted],
  );

  const handleStartPodcast = async () => {
    setLoading(true);
    setStatusNote(null);
    stopGuidanceAudio();
    try {
      const res = await fetch('/api/edina/podcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'start_podcast',
          subject,
          topic,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusNote(data.error || 'Unable to start podcast session.');
        return;
      }
      setPodcastSessionId(data.podcastSessionId ?? null);
      setCohortType(data.cohortType === 'adult' ? 'adult' : 'minor');
      const nextTurns = Array.isArray(data.turns) ? data.turns : [];
      setTurns(nextTurns);
      if (nextTurns[0]) {
        speakTurn('edina', nextTurns[0].text);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleNextEddyTurn = async () => {
    if (eddyPending || turns.length === 0) return;
    setEddyPending(true);
    setStatusNote(null);
    try {
      const res = await fetch('/api/edina/podcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'next_eddy_turn',
          podcastSessionId,
          subject,
          topic,
          turns,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusNote(data.error || 'Eddy is waiting before asking the next question.');
        return;
      }
      const nextTurns: PodcastTurnRecord[] = Array.isArray(data.turns) ? data.turns : turns;
      setTurns(nextTurns);
      if (data.eddyTurn && data.edinaTurn) {
        speakTurn('eddy', data.eddyTurn.text, () => {
          speakTurn('edina', data.edinaTurn.text);
        });
      }
    } finally {
      setEddyPending(false);
    }
  };

  const handleAskEdina = async (customText?: string) => {
    const text = (customText ?? learnerInput).trim();
    if (!text || loading) return;
    if (!customText) setLearnerInput('');
    setLoading(true);
    setStatusNote(null);

    try {
      const res = await fetch('/api/edina/podcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'learner_question',
          podcastSessionId,
          subject,
          topic,
          message: text,
          intendedRecipient: 'edina',
          turns,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusNote(data.error || 'Could not reach Tutor Edina.');
        return;
      }
      const nextTurns: PodcastTurnRecord[] = Array.isArray(data.turns) ? data.turns : turns;
      setTurns(nextTurns);
      const lastEdina = [...nextTurns].reverse().find((t) => t.speaker === 'edina');
      if (lastEdina) {
        speakTurn('edina', lastEdina.text);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSaveReplay = async () => {
    if (!podcastSessionId) return;
    await fetch('/api/edina/podcast', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'complete_podcast',
        podcastSessionId,
      }),
    });
    setStatusNote('Podcast replay saved! You can revisit Eddy’s questions and Edina’s answers anytime.');
  };

  return (
    <div className="mx-auto max-w-[1440px] space-y-6 pb-16">
      {/* Header */}
      <section className="rounded-[28px] border-[3px] border-dark bg-gradient-to-r from-[#0A1628] via-[#1B3461] to-[#0F172A] text-white p-6 sm:p-8 shadow-[6px_6px_0px_#F5C518]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-yellow text-dark px-3 py-1 text-[11px] font-black uppercase">
                <Podcast className="h-3.5 w-3.5" /> Live Podcast Class · {cohortType === 'adult' ? 'Adult Cohort' : 'Minor Cohort'}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/25 px-3 py-1 text-[11px] font-bold">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" /> {gradeLevelName} · Edina Teaches, Eddy Thinks Out Loud
              </span>
            </div>
            <h1 className="font-heading text-2xl sm:text-3xl font-black">
              Edina &amp; Eddy Live Podcast Studio
            </h1>
            <p className="text-xs sm:text-sm font-semibold text-slate-200 max-w-2xl">
              Tutor Edina teaches in depth while Eddy asks the exact questions on a learner&apos;s mind. Have a question of your own? Ask Tutor Edina directly anytime.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setAudioOnlyMode((v) => !v)}
              className={`rounded-xl border-2 border-dark px-3 py-2 text-xs font-black cursor-pointer ${
                audioOnlyMode ? 'bg-yellow text-dark' : 'bg-white/15 text-white'
              }`}
            >
              <Headphones className="inline h-3.5 w-3.5 mr-1" /> Audio-Only
            </button>
            <button
              type="button"
              onClick={() => setShowCaptions((v) => !v)}
              className={`rounded-xl border-2 border-dark px-3 py-2 text-xs font-black cursor-pointer ${
                showCaptions ? 'bg-yellow text-dark' : 'bg-white/15 text-white'
              }`}
            >
              <Captions className="inline h-3.5 w-3.5 mr-1" /> Captions
            </button>
            <button
              type="button"
              onClick={() => {
                if (!voiceMuted) stopGuidanceAudio();
                setVoiceMuted((v) => !v);
              }}
              className="rounded-xl border-2 border-dark bg-white text-dark px-3 py-2 text-xs font-black cursor-pointer"
            >
              {voiceMuted ? <VolumeX className="inline h-3.5 w-3.5" /> : <Volume2 className="inline h-3.5 w-3.5" />}
            </button>
            <Link
              href="/dash/student/virtual-class"
              className="inline-flex items-center gap-1.5 rounded-xl border-2 border-dark bg-yellow px-4 py-2 text-xs font-black uppercase text-dark"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Virtual Class
            </Link>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-12 gap-2.5 bg-white/10 border border-white/20 rounded-2xl p-3">
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Subject"
            className="md:col-span-3 rounded-xl border-2 border-dark bg-white px-3 py-2 text-xs sm:text-sm font-bold text-dark"
          />
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Podcast Lesson Topic"
            className="md:col-span-6 rounded-xl border-2 border-dark bg-white px-3 py-2 text-xs sm:text-sm font-bold text-dark"
          />
          <button
            type="button"
            disabled={loading}
            onClick={handleStartPodcast}
            className="md:col-span-3 rounded-xl border-2 border-dark bg-yellow px-4 py-2 text-xs font-black uppercase text-dark cursor-pointer"
          >
            {loading ? 'Starting...' : 'Join Live Podcast Class'}
          </button>
        </div>
      </section>

      {statusNote && (
        <div className="rounded-2xl border-2 border-dark bg-amber-100 px-4 py-3 text-xs sm:text-sm font-bold text-dark">
          {statusNote}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Two-Speaker Podcast Stage */}
        <div className="xl:col-span-8 space-y-5">
          {!audioOnlyMode && (
            <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div
                className={`rounded-[24px] border-[3px] border-dark bg-white p-5 shadow-[5px_5px_0px_#060E1C] flex items-center gap-4 ${
                  activeSpeaker === 'edina' ? 'ring-4 ring-yellow' : ''
                }`}
              >
                <img
                  src={TUTOR_EDINA_AVATAR.src}
                  alt="Tutor Edina"
                  className="h-16 w-16 rounded-2xl border-2 border-dark object-cover object-top"
                />
                <div>
                  <span className="rounded-full bg-emerald-100 border border-dark px-2 py-0.5 text-[10px] font-black uppercase text-dark">
                    Teacher (AI Tutor)
                  </span>
                  <h2 className="font-heading text-lg font-black text-dark mt-1">Tutor Edina</h2>
                  <p className="text-xs font-semibold text-dark/70">
                    Teaches lessons, checks understanding, answers every learner question.
                  </p>
                </div>
              </div>

              <div
                className={`rounded-[24px] border-[3px] border-dark bg-white p-5 shadow-[5px_5px_0px_#060E1C] flex items-center gap-4 ${
                  activeSpeaker === 'eddy' ? 'ring-4 ring-sky-400' : ''
                }`}
              >
                <img
                  src={EDDY_AVATAR_SRC}
                  alt="Eddy"
                  className="h-16 w-16 rounded-2xl border-2 border-dark object-cover object-top"
                />
                <div>
                  <span className="rounded-full bg-sky-100 border border-dark px-2 py-0.5 text-[10px] font-black uppercase text-dark">
                    Thinker Boss
                  </span>
                  <h2 className="font-heading text-lg font-black text-dark mt-1">Eddy</h2>
                  <p className="text-xs font-semibold text-dark/70">
                    Voices curious questions to Tutor Edina—never teaches or answers students.
                  </p>
                </div>
              </div>
            </section>
          )}

          {showCaptions && (
            <div className="rounded-2xl border-[3px] border-dark bg-[#0A1628] text-white p-4">
              <p className="text-[10px] font-black uppercase tracking-widest text-yellow mb-1">
                Live Captions
              </p>
              <p className="text-sm font-semibold text-slate-100">{liveCaption}</p>
            </div>
          )}

          {/* Transcript Bubbles & Orchestrator Pacing Trigger */}
          <section className="rounded-[26px] border-[3px] border-dark bg-white p-5 shadow-[6px_6px_0px_#060E1C] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-dark/10 pb-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase text-dark">
                <Radio className="h-4 w-4 text-rose-500" /> Podcast Conversation
              </span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={eddyPending || turns.length === 0}
                  onClick={handleNextEddyTurn}
                  className="rounded-xl border-2 border-dark bg-sky-100 hover:bg-sky-200 px-3 py-1.5 text-xs font-black text-dark cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="inline h-3.5 w-3.5 mr-1" />
                  {eddyPending ? 'Eddy asking Edina...' : 'Next Eddy Thinking Pause'}
                </button>
                {podcastSessionId && (
                  <button
                    type="button"
                    onClick={handleSaveReplay}
                    className="rounded-xl border-2 border-dark bg-emerald-100 hover:bg-emerald-200 px-3 py-1.5 text-xs font-black text-dark cursor-pointer"
                  >
                    Save Replay
                  </button>
                )}
              </div>
            </div>

            <div className="max-h-[380px] overflow-y-auto space-y-3 pr-1">
              {turns.length === 0 ? (
                <p className="text-xs sm:text-sm font-semibold text-dark/65">
                  Tap <strong>Join Live Podcast Class</strong> above to begin the session.
                </p>
              ) : (
                turns.map((turn) => (
                  <div
                    key={turn.id}
                    className={`rounded-2xl border-2 border-dark p-3.5 space-y-1 ${
                      turn.speaker === 'eddy'
                        ? 'bg-sky-50 mr-6'
                        : turn.speaker === 'student'
                        ? 'bg-yellow/35 ml-6'
                        : 'bg-off-white'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-black uppercase text-navy">
                        {turn.name}
                        {turn.questionType ? ` · ${turn.questionType}` : ''}
                      </span>
                      {turn.speaker !== 'student' && (
                        <button
                          type="button"
                          onClick={() => speakTurn(turn.speaker === 'eddy' ? 'eddy' : 'edina', turn.text)}
                          className="text-[11px] font-black text-dark/70 hover:text-dark cursor-pointer"
                        >
                          <Play className="inline h-3 w-3 mr-0.5" /> Play
                        </button>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm font-semibold text-dark">{turn.text}</p>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        {/* Right: Single Input Channel to Tutor Edina ONLY + Replay Archive */}
        <div className="xl:col-span-4 space-y-5">
          <section className="rounded-[26px] border-[3px] border-dark bg-white p-5 shadow-[6px_6px_0px_#060E1C] space-y-3">
            <h2 className="font-heading text-base font-black text-dark">
              Ask Tutor Edina (Your Question Comes First)
            </h2>
            <p className="text-xs font-semibold text-dark/70">
              All learner messages go straight to Tutor Edina—Eddy listens and never answers students.
            </p>
            <button
              type="button"
              onClick={() => handleAskEdina("I'm confused — please explain that part again in simpler words.")}
              className="w-full rounded-xl border-2 border-dark bg-rose-100 hover:bg-rose-200 px-3 py-2 text-xs font-black text-dark cursor-pointer"
            >
              <HelpCircle className="inline h-3.5 w-3.5 mr-1" /> I&apos;m Confused (Signal Tutor Edina)
            </button>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleAskEdina();
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={learnerInput}
                onChange={(e) => setLearnerInput(e.target.value)}
                placeholder={`Ask Tutor Edina, ${firstName}...`}
                className="flex-1 rounded-xl border-2 border-dark bg-off-white px-3 py-2 text-xs sm:text-sm font-semibold text-dark"
              />
              {speech.supported && (
                <button
                  type="button"
                  onClick={() => (speech.isListening ? speech.stopListening() : speech.startListening())}
                  className={`rounded-xl border-2 border-dark p-2 cursor-pointer ${
                    speech.isListening ? 'bg-rose-500 text-white' : 'bg-white text-dark'
                  }`}
                >
                  {speech.isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                </button>
              )}
              <button
                type="submit"
                disabled={loading || !learnerInput.trim()}
                className="rounded-xl border-2 border-dark bg-yellow px-3 py-2 text-dark font-black cursor-pointer disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </section>

          <section className="rounded-[26px] border-[3px] border-dark bg-white p-5 shadow-[6px_6px_0px_#060E1C] space-y-3">
            <h2 className="font-heading text-base font-black text-dark">Saved Podcast Replays</h2>
            {replays.length === 0 ? (
              <p className="text-xs font-semibold text-dark/65">
                Completed podcast sessions for your cohort will appear here for revision.
              </p>
            ) : (
              <div className="space-y-2 max-h-[260px] overflow-y-auto">
                {replays.slice(0, 6).map((rp) => (
                  <button
                    key={rp.id}
                    type="button"
                    onClick={() => {
                      setPodcastSessionId(rp.id);
                      setSubject(rp.subject);
                      setTopic(rp.topic);
                      setTurns(Array.isArray(rp.turns) ? rp.turns : []);
                    }}
                    className="w-full text-left rounded-xl border-2 border-dark bg-off-white hover:bg-yellow/25 p-3 cursor-pointer"
                  >
                    <p className="text-xs font-black text-dark">{rp.topic}</p>
                    <p className="text-[11px] font-semibold text-dark/65">
                      {rp.subject} · {Array.isArray(rp.turns) ? rp.turns.length : 0} turns
                    </p>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
