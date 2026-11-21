'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  Glasses,
  BookOpen,
  Pencil,
  ArrowLeft,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Star,
  Award,
  WifiOff,
  Wifi,
  Download,
  Trash2,
} from 'lucide-react';
import { VRLabExplorer } from '@/components/classroom/VRLabExplorer';
import {
  getBackpackSummary,
  recordOfflineQuizAttempt,
  saveHomeworkToJournal,
  isBrowserOnline,
} from '@/lib/offline/offlineSyncEngine';
import { playSound } from '@/utils/sounds';

type OfflineTab = 'vrlab' | 'quizzes' | 'whiteboard' | 'notes';

interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  subject?: string;
}

const DEFAULT_OFFLINE_QUIZ: QuizQuestion[] = [
  {
    id: 'math_1',
    subject: 'Mathematics',
    question: 'What is 15 × 8?',
    options: ['100', '110', '120', '130'],
    correctIndex: 2,
    explanation: '15 × 8 = 120 (10 × 8 = 80, 5 × 8 = 40, 80 + 40 = 120).',
  },
  {
    id: 'sci_1',
    subject: 'Science',
    question: 'Which blood vessel carries oxygenated blood away from the heart to the rest of the body?',
    options: ['Vena Cava', 'Aorta', 'Pulmonary Artery', 'Capillary'],
    correctIndex: 1,
    explanation: 'The Aorta is the largest artery in the human body, pumping oxygen-rich blood from the left ventricle.',
  },
  {
    id: 'math_2',
    subject: 'Mathematics',
    question: 'What is 3/4 of 100?',
    options: ['25', '50', '75', '80'],
    correctIndex: 2,
    explanation: '100 divided by 4 is 25. 25 multiplied by 3 is 75.',
  },
  {
    id: 'sci_2',
    subject: 'Science',
    question: 'Which planet in our solar system has supersonic winds roaring at over 2,100 km/h?',
    options: ['Mars', 'Jupiter', 'Neptune', 'Saturn'],
    correctIndex: 2,
    explanation: 'Neptune is the outermost ice giant and has the fastest recorded winds in the solar system.',
  },
  {
    id: 'eng_1',
    subject: 'English',
    question: 'Identify the adverb in the sentence: "The student listened carefully to the tutor."',
    options: ['student', 'listened', 'carefully', 'tutor'],
    correctIndex: 2,
    explanation: '"Carefully" describes how the student listened (modifies the verb listened).',
  },
];

export default function OfflineLearningStationPage() {
  const [activeTab, setActiveTab] = useState<OfflineTab>('vrlab');
  const [isOnline, setIsOnline] = useState(true);

  // Quiz state
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>(DEFAULT_OFFLINE_QUIZ);
  const [currentQIdx, setCurrentQIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [quizScore, setQuizScore] = useState(0);
  const [quizCompleted, setQuizCompleted] = useState(false);
  const [savedToBackpack, setSavedToBackpack] = useState(false);

  // Whiteboard drawing state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawColor, setDrawColor] = useState('#F5C518');
  const [drawSize, setDrawSize] = useState(3);
  const [whiteboardSaved, setWhiteboardSaved] = useState(false);

  useEffect(() => {
    setIsOnline(isBrowserOnline());
    const handleNet = () => setIsOnline(isBrowserOnline());
    window.addEventListener('online', handleNet);
    window.addEventListener('offline', handleNet);

    // Load packed questions from Backpack if available
    getBackpackSummary().then((summary) => {
      if (summary.data) {
        const allQuestions: QuizQuestion[] = [];
        Object.entries(summary.data).forEach(([subj, questions]) => {
          questions.forEach((q: any) => {
            allQuestions.push({
              id: q.id || `q_${Math.random()}`,
              subject: subj,
              question: q.question,
              options: q.options || [],
              correctIndex: q.correctIndex ?? 0,
              explanation: q.explanation || 'Great job answering!',
            });
          });
        });
        if (allQuestions.length > 0) {
          setQuizQuestions(allQuestions);
        }
      }
    });

    return () => {
      window.removeEventListener('online', handleNet);
      window.removeEventListener('offline', handleNet);
    };
  }, []);

  // Simple Whiteboard Handlers
  const handleStartDraw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    setIsDrawing(true);
    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    ctx.beginPath();
    ctx.moveTo(clientX - rect.left, clientY - rect.top);
  };

  const handleDraw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    ctx.lineTo(clientX - rect.left, clientY - rect.top);
    ctx.strokeStyle = drawColor;
    ctx.lineWidth = drawSize;
    ctx.lineCap = 'round';
    ctx.stroke();
  };

  const handleStopDraw = () => {
    setIsDrawing(false);
  };

  const handleClearWhiteboard = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#060E1C';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    setWhiteboardSaved(false);
  };

  const handleSaveWhiteboard = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    await saveHomeworkToJournal({
      title: `Offline Practice Sheet (${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`,
      subject: 'Whiteboard Practice',
      content: dataUrl,
    });
    setWhiteboardSaved(true);
    playSound('correct');
    setTimeout(() => setWhiteboardSaved(false), 4000);
  };

  // Initialize canvas
  useEffect(() => {
    if (activeTab === 'whiteboard' && canvasRef.current) {
      const canvas = canvasRef.current;
      canvas.width = canvas.parentElement?.clientWidth || 800;
      canvas.height = 500;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#060E1C';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
    }
  }, [activeTab]);

  // Quiz Answer selection
  const handleSelectAnswer = (idx: number) => {
    if (isAnswered) return;
    setSelectedOption(idx);
    setIsAnswered(true);

    const isCorrect = idx === quizQuestions[currentQIdx].correctIndex;
    if (isCorrect) {
      setQuizScore((prev) => prev + 1);
      playSound('correct');
    } else {
      playSound('wrong');
    }
  };

  const handleNextQuestion = async () => {
    if (currentQIdx + 1 < quizQuestions.length) {
      setCurrentQIdx((prev) => prev + 1);
      setSelectedOption(null);
      setIsAnswered(false);
    } else {
      setQuizCompleted(true);
      // Save completed attempt to IndexedDB
      await recordOfflineQuizAttempt({
        quizId: `offline_pack_${Date.now()}`,
        title: 'Offline Backpack Practice Quiz',
        subject: quizQuestions[0]?.subject || 'General Practice',
        score: quizScore + (selectedOption === quizQuestions[currentQIdx].correctIndex ? 1 : 0),
        total: quizQuestions.length,
        answers: {},
      });
      setSavedToBackpack(true);
    }
  };

  const handleRestartQuiz = () => {
    setCurrentQIdx(0);
    setSelectedOption(null);
    setIsAnswered(false);
    setQuizScore(0);
    setQuizCompleted(false);
    setSavedToBackpack(false);
  };

  const curQ = quizQuestions[currentQIdx];

  return (
    <main className="min-h-screen bg-[#060E1C] text-white flex flex-col font-sans">
      {/* Top Offline Header */}
      <header className="h-14 sm:h-16 border-b-[2.5px] border-dark bg-[#0a1428] px-3 sm:px-6 flex items-center justify-between shrink-0 shadow-lg z-30">
        <div className="flex items-center gap-3">
          <Link
            href="/dash/student"
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 flex items-center justify-center text-white active:scale-95 transition-all"
            title="Return to Student Dashboard"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="flex items-center gap-2">
            <span className="text-xl">🎒</span>
            <div>
              <h1 className="font-heading font-black text-xs sm:text-sm text-yellow uppercase tracking-wider flex items-center gap-1.5">
                Edvoura Offline Learning Station
              </h1>
              <p className="text-[10px] text-white/60 hidden sm:block">
                Zero internet needed • 3D models, math whiteboard, and quizzes run on your device
              </p>
            </div>
          </div>
        </div>

        {/* Status Pill */}
        <div className="flex items-center gap-2">
          {isOnline ? (
            <span className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[10px] font-black uppercase">
              <Wifi className="w-3 h-3 text-emerald-400" /> Online Mode
            </span>
          ) : (
            <span className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[10px] font-black uppercase animate-pulse">
              <WifiOff className="w-3 h-3 text-amber-400" /> Offline Mode
            </span>
          )}
        </div>
      </header>

      {/* Activity Navigation Tabs */}
      <nav aria-label="Offline Learning Activities" className="h-12 border-b border-white/10 bg-[#081020] px-3 sm:px-6 flex items-center gap-1 sm:gap-2 shrink-0 overflow-x-auto no-scrollbar">
        {[
          { id: 'vrlab', label: '🪐 3D & VR Explorer', icon: Glasses },
          { id: 'quizzes', label: '⚡ Practice Quizzes', icon: BookOpen },
          { id: 'whiteboard', label: '🎨 Offline Whiteboard', icon: Pencil },
          { id: 'notes', label: '📖 Curriculum Notes', icon: Award },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as OfflineTab)}
              className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all shrink-0 border ${
                isActive
                  ? 'bg-yellow text-dark border-dark shadow-[2px_2px_0px_#060E1C]'
                  : 'bg-white/5 hover:bg-white/10 text-white/70 border-white/10'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Main Workspace Area */}
      <div className="flex-1 min-h-0 relative flex flex-col">
        {/* TAB 1: 3D / VR LAB (100% Client-Side WebGL) */}
        {activeTab === 'vrlab' && (
          <div className="flex-1 w-full h-full relative">
            <VRLabExplorer role="student" />
          </div>
        )}

        {/* TAB 2: SPEED QUIZ ARENA (IndexedDB Powered) */}
        {activeTab === 'quizzes' && (
          <div className="flex-1 overflow-y-auto p-4 sm:p-8 flex items-center justify-center">
            <div className="w-full max-w-xl bg-[#0B192C] border-[3px] border-dark rounded-3xl p-6 sm:p-8 shadow-[8px_8px_0px_#060E1C]">
              {!quizCompleted ? (
                <>
                  <div className="flex items-center justify-between pb-3 border-b border-white/10 mb-5">
                    <span className="px-2.5 py-1 rounded-full bg-yellow/20 text-yellow text-xs font-black uppercase">
                      {curQ.subject || 'Practice Quiz'}
                    </span>
                    <span className="text-xs font-black text-white/60">
                      Question {currentQIdx + 1} of {quizQuestions.length}
                    </span>
                  </div>

                  <h3 className="font-heading font-black text-lg sm:text-xl text-white mb-6 leading-snug">
                    {curQ.question}
                  </h3>

                  <div className="space-y-3 mb-6">
                    {curQ.options.map((opt, idx) => {
                      let btnStyle = 'bg-white/5 border-white/10 text-white hover:bg-white/10';
                      if (isAnswered) {
                        if (idx === curQ.correctIndex) {
                          btnStyle = 'bg-emerald-600 border-emerald-400 text-white font-black';
                        } else if (idx === selectedOption) {
                          btnStyle = 'bg-rose-600 border-rose-400 text-white font-black';
                        } else {
                          btnStyle = 'bg-white/5 border-white/5 text-white/40';
                        }
                      }
                      return (
                        <button
                          key={idx}
                          onClick={() => handleSelectAnswer(idx)}
                          disabled={isAnswered}
                          className={`w-full text-left p-3.5 sm:p-4 rounded-2xl border-2 transition-all flex items-center justify-between text-sm font-bold ${btnStyle}`}
                        >
                          <span>{opt}</span>
                          {isAnswered && idx === curQ.correctIndex && (
                            <CheckCircle2 className="w-5 h-5 text-emerald-200 shrink-0" />
                          )}
                          {isAnswered && idx === selectedOption && idx !== curQ.correctIndex && (
                            <XCircle className="w-5 h-5 text-rose-200 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {isAnswered && (
                    <div className="p-4 rounded-2xl bg-white/5 border border-white/10 mb-6 text-xs text-white/80 leading-relaxed">
                      <p className="font-black uppercase text-yellow mb-1">Explanation:</p>
                      <p>{curQ.explanation}</p>
                    </div>
                  )}

                  {isAnswered && (
                    <button
                      onClick={handleNextQuestion}
                      className="w-full py-3.5 rounded-2xl bg-yellow hover:bg-yellow/90 text-dark font-black text-xs uppercase tracking-wider border-2 border-dark shadow-[4px_4px_0px_#060E1C] active:scale-95 transition-all"
                    >
                      {currentQIdx + 1 < quizQuestions.length ? 'Next Question →' : 'Finish Quiz & Save'}
                    </button>
                  )}
                </>
              ) : (
                <div className="text-center py-6">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-3xl bg-yellow text-dark border-[3px] border-dark flex items-center justify-center font-black text-3xl shadow-[4px_4px_0px_#060E1C]">
                    🏆
                  </div>
                  <h3 className="font-heading font-black text-2xl text-white uppercase mb-2">
                    Quiz Completed!
                  </h3>
                  <p className="text-sm text-white/80 mb-6">
                    You scored <span className="font-black text-yellow text-lg">{quizScore}</span> out of{' '}
                    <span className="font-black text-white text-lg">{quizQuestions.length}</span>
                  </p>

                  {savedToBackpack && (
                    <div className="p-3 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-black uppercase mb-6 flex items-center justify-center gap-2">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Saved to Device Backpack • Will auto-sync to teacher</span>
                    </div>
                  )}

                  <div className="flex gap-3 justify-center">
                    <button
                      onClick={handleRestartQuiz}
                      className="px-5 py-3 rounded-2xl bg-yellow text-dark font-black text-xs uppercase border-2 border-dark shadow-[3px_3px_0px_#060E1C] active:scale-95"
                    >
                      Take Quiz Again
                    </button>
                    <button
                      onClick={() => setActiveTab('vrlab')}
                      className="px-5 py-3 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-black text-xs uppercase border border-white/20 active:scale-95"
                    >
                      Explore 3D Lab
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: OFFLINE WHITEBOARD & SCRATCHPAD */}
        {activeTab === 'whiteboard' && (
          <div className="flex-1 flex flex-col p-4 sm:p-6 min-h-0">
            {/* Whiteboard Controls */}
            <div className="h-12 bg-[#0B192C] border-2 border-dark rounded-2xl px-4 flex items-center justify-between mb-3 shadow-[3px_3px_0px_#060E1C] shrink-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-black uppercase text-yellow">Color:</span>
                {['#F5C518', '#38BDF8', '#4ADE80', '#F43F5E', '#FFFFFF'].map((c) => (
                  <button
                    key={c}
                    onClick={() => setDrawColor(c)}
                    className={`w-6 h-6 rounded-full border-2 transition-transform ${
                      drawColor === c ? 'scale-125 border-white shadow-md' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}

                <span className="text-xs font-black uppercase text-white/60 ml-3">Size:</span>
                {[2, 4, 8].map((s) => (
                  <button
                    key={s}
                    onClick={() => setDrawSize(s)}
                    className={`px-2 py-0.5 rounded text-[10px] font-black ${
                      drawSize === s ? 'bg-white text-dark' : 'bg-white/10 text-white/60'
                    }`}
                  >
                    {s}px
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleClearWhiteboard}
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-[11px] font-black uppercase flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Clear
                </button>
                <button
                  onClick={handleSaveWhiteboard}
                  className="px-3.5 py-1.5 rounded-xl bg-yellow text-dark text-[11px] font-black uppercase border border-dark shadow-[1.5px_1.5px_0px_#060E1C] flex items-center gap-1 active:scale-95"
                >
                  <Download className="w-3.5 h-3.5" /> Save to Backpack
                </button>
              </div>
            </div>

            {whiteboardSaved && (
              <div className="mb-2 p-2 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-black uppercase text-center animate-in fade-in">
                Drawing saved safely to your local Edvoura Backpack!
              </div>
            )}

            {/* Canvas */}
            <div className="flex-1 w-full min-h-[400px] border-[3px] border-dark rounded-3xl overflow-hidden shadow-[6px_6px_0px_#060E1C] bg-[#060E1C] cursor-crosshair relative">
              <canvas
                ref={canvasRef}
                onMouseDown={handleStartDraw}
                onMouseMove={handleDraw}
                onMouseUp={handleStopDraw}
                onMouseLeave={handleStopDraw}
                onTouchStart={handleStartDraw}
                onTouchMove={handleDraw}
                onTouchEnd={handleStopDraw}
                className="w-full h-full block touch-none"
              />
            </div>
          </div>
        )}

        {/* TAB 4: CURRICULUM SUMMARY NOTES */}
        {activeTab === 'notes' && (
          <div className="flex-1 overflow-y-auto p-4 sm:p-8">
            <div className="max-w-4xl mx-auto space-y-6">
              <div className="p-6 rounded-3xl bg-[#0B192C] border-[3px] border-dark shadow-[6px_6px_0px_#060E1C]">
                <h3 className="font-heading font-black text-lg text-yellow uppercase mb-3 flex items-center gap-2">
                  📐 Mathematics Formulas (Grade 4 - 6)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs leading-relaxed text-white/80">
                  <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                    <p className="font-black text-white mb-1">Perimeter of Rectangle</p>
                    <p className="text-yellow font-bold">P = 2 × (Length + Width)</p>
                  </div>
                  <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                    <p className="font-black text-white mb-1">Area of Rectangle</p>
                    <p className="text-yellow font-bold">Area = Length × Width</p>
                  </div>
                  <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                    <p className="font-black text-white mb-1">Volume of Rectangular Prism</p>
                    <p className="text-yellow font-bold">Volume = Length × Width × Height</p>
                  </div>
                  <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                    <p className="font-black text-white mb-1">Profit &amp; Loss</p>
                    <p className="text-yellow font-bold">Profit = Selling Price − Cost Price</p>
                  </div>
                </div>
              </div>

              <div className="p-6 rounded-3xl bg-[#0B192C] border-[3px] border-dark shadow-[6px_6px_0px_#060E1C]">
                <h3 className="font-heading font-black text-lg text-sky-400 uppercase mb-3 flex items-center gap-2">
                  🔬 Science Key Concepts
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs leading-relaxed text-white/80">
                  <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                    <p className="font-black text-white mb-1">Circulatory System</p>
                    <p>The heart has 4 chambers: Right Atrium, Right Ventricle, Left Atrium, Left Ventricle.</p>
                  </div>
                  <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                    <p className="font-black text-white mb-1">Earth's Layers</p>
                    <p>Crust (outer), Mantle (molten rock), Outer Core (liquid iron), Inner Core (solid iron-nickel).</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
