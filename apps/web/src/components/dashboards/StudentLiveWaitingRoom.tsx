'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Video, PlayCircle, Clock, MessageCircle, Sparkles, Tv, Rocket } from 'lucide-react';
import type { StudentDashboardData } from '@/lib/app-context';

export default function StudentLiveWaitingRoom({ 
  dashboard, 
  band 
}: { 
  dashboard: StudentDashboardData, 
  band: '1-3' | '4-6' | '7-12' 
}) {
  const sortedLessons = [...(dashboard.upcomingLessons || [])].sort((a, b) => {
    if (!a.scheduledStartAt) return 1;
    if (!b.scheduledStartAt) return -1;
    return new Date(a.scheduledStartAt).getTime() - new Date(b.scheduledStartAt).getTime();
  });
  const nextLesson = sortedLessons[0];

  const checkIsLive = () => {
    if (!nextLesson) return false;
    const status = (nextLesson as any).status;
    if (status === 'in_progress' || status === 'live') return true;
    if (nextLesson.scheduledStartAt) {
      const timeUntilStart = new Date(nextLesson.scheduledStartAt).getTime() - Date.now();
      return timeUntilStart <= 10 * 60 * 1000;
    }
    return false;
  };

  const [isEarly, setIsEarly] = useState(() => !checkIsLive());
  
  // Support persistent meet links if defined in the profile
  const personalMeetUrl = dashboard.profile.personalMeetUrl;
  const joinUrl = nextLesson?.joinUrl || personalMeetUrl;

  // Periodic check for lesson start
  useEffect(() => {
    setIsEarly(!checkIsLive());
    const interval = setInterval(() => {
      setIsEarly(!checkIsLive());
    }, 10000);
    return () => clearInterval(interval);
  }, [nextLesson]);

  if (!nextLesson && !personalMeetUrl) {
    return (
      <div className="py-24 text-center bg-white border-[4px] border-dark border-dashed rounded-[40px] shadow-[10px_10px_0px_#060E1C]">
        <div className="text-6xl mb-4">📅</div>
        <h3 className="text-3xl font-black text-dark">No Live Classes Scheduled Yet</h3>
        <p className="text-lg font-semibold text-dark/60 mt-2">
          When your tutor schedules a class or shares a Google Meet link, it will appear right here.
        </p>
      </div>
    );
  }

  if (!nextLesson && personalMeetUrl) {
    return (
      <div className="bg-white border-[4px] border-dark rounded-[40px] p-10 sm:p-14 shadow-[12px_12px_0px_#060E1C] text-center space-y-6">
        <div className="h-24 w-24 rounded-full bg-emerald-100 border-[4px] border-dark flex items-center justify-center text-5xl mx-auto">
          🎥
        </div>
        <div className="space-y-2">
          <h2 className="text-3xl sm:text-4xl font-black text-dark tracking-tight">Your 1-on-1 Google Meet Classroom</h2>
          <p className="text-base font-bold text-dark/60">
            Your tutor assigned a dedicated live classroom link for your personal sessions.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-4">
          <a
            href={personalMeetUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-3 px-8 py-4 bg-emerald-400 text-dark border-[4px] border-dark rounded-2xl font-black uppercase text-base tracking-wider shadow-[6px_6px_0px_#060E1C] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none transition-all"
          >
            <Video className="h-6 w-6" /> Join Google Meet
          </a>
          <Link
            href={`/dash/student/live/classroom?lessonId=1on1-${dashboard.profile.userId}`}
            className="inline-flex items-center gap-3 px-8 py-4 bg-yellow text-dark border-[4px] border-dark rounded-2xl font-black uppercase text-base tracking-wider shadow-[6px_6px_0px_#060E1C] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none transition-all"
          >
            <PlayCircle className="h-6 w-6" /> Enter Interactive Classroom
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <header className="flex flex-col md:flex-row items-center justify-between gap-6 bg-white border-[4px] border-dark rounded-[40px] p-8 shadow-[10px_10px_0px_#060E1C]">
        <div className="flex items-center gap-6">
           <div className="h-20 w-20 rounded-full bg-red-100 border-[3px] border-dark flex items-center justify-center text-4xl animate-pulse">
              🎥
           </div>
           <div>
              <h1 className="text-4xl font-black text-dark tracking-tight leading-none">{nextLesson.title}</h1>
              <p className="text-lg font-bold text-dark/50 mt-2">{nextLesson.subjectName} • {nextLesson.classTitle}</p>
           </div>
        </div>
        <div className="px-6 py-3 bg-slate-100 border-[3px] border-dark rounded-2xl flex items-center gap-3">
           <div className={`h-3 w-3 rounded-full animate-ping ${isEarly ? 'bg-orange-500' : 'bg-red-500'}`} />
           <span className="text-sm font-black uppercase tracking-widest text-dark">
             {isEarly ? 'Waiting Room' : 'Class is Live!'}
           </span>
        </div>
      </header>

      {isEarly ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
           <div className="lg:col-span-8 space-y-8">
              <div className="bg-white border-[6px] border-dark rounded-[40px] overflow-hidden shadow-[12px_12px_0px_#060E1C]">
                 <div className="bg-indigo-600 p-6 border-b-[4px] border-dark flex items-center justify-between">
                    <div className="flex items-center gap-3 text-white">
                       <Tv className="h-6 w-6" />
                       <span className="text-xs font-black uppercase tracking-widest">Pre-Class Waiting Room</span>
                    </div>
                    <span className="px-4 py-1 bg-white/20 rounded-full text-[10px] font-black text-white uppercase tracking-widest">
                       {nextLesson.tutorName ? `Tutor: ${nextLesson.tutorName}` : 'Tutor joins soon'}
                    </span>
                 </div>
                 <div className="p-8 sm:p-12 bg-slate-50 space-y-6 text-left">
                    <div className="space-y-2">
                       <h2 className="text-2xl sm:text-3xl font-black text-dark">
                          Class Starts at {new Date(nextLesson.scheduledStartAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                       </h2>
                       <p className="text-sm sm:text-base font-bold text-dark/65">
                          Have your notebook ready. You can open the Google Meet room or step into the interactive classroom when your tutor begins.
                       </p>
                    </div>
                    <div className="flex flex-wrap gap-4 pt-2">
                       {joinUrl && (
                         <a
                           href={joinUrl}
                           target="_blank"
                           rel="noopener noreferrer"
                           className="inline-flex items-center gap-2.5 px-6 py-4 bg-emerald-400 text-dark border-[3px] border-dark rounded-2xl font-black uppercase text-sm tracking-wider shadow-[5px_5px_0px_#060E1C] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none transition-all"
                         >
                            <Video className="h-5 w-5" /> Open Google Meet Link
                         </a>
                       )}
                       <Link
                         href={`/dash/student/live/classroom?lessonId=${nextLesson.id}`}
                         className="inline-flex items-center gap-2.5 px-6 py-4 bg-yellow text-dark border-[3px] border-dark rounded-2xl font-black uppercase text-sm tracking-wider shadow-[5px_5px_0px_#060E1C] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none transition-all"
                       >
                          <PlayCircle className="h-5 w-5" /> Enter Interactive Classroom
                       </Link>
                    </div>
                 </div>
              </div>
           </div>

           <div className="lg:col-span-4 space-y-6 text-left">
              <div className="bg-white border-[4px] border-dark rounded-[40px] p-8 shadow-[8px_8px_0px_#060E1C] space-y-6">
                 <h3 className="text-2xl font-black text-dark uppercase tracking-tight flex items-center gap-2">
                    <Sparkles className="h-6 w-6 text-yellow" />
                    Who's Here?
                 </h3>
                 <div className="space-y-4">
                    <div className="flex items-center gap-3">
                       <div className="h-10 w-10 rounded-full bg-blue-100 border-2 border-dark flex items-center justify-center font-black">
                         {dashboard.profile.fullName?.[0]?.toUpperCase() || 'U'}
                       </div>
                       <p className="text-sm font-bold text-dark">{dashboard.profile.fullName || 'You'}</p>
                    </div>
                    <div className="flex items-center gap-3 opacity-40 italic">
                       <div className="h-10 w-10 rounded-full bg-slate-100 border-2 border-dashed border-dark flex items-center justify-center font-black">?</div>
                       <p className="text-sm font-bold text-dark">Waiting for others...</p>
                    </div>
                 </div>
              </div>

              <div className="bg-yellow border-[4px] border-dark rounded-[40px] p-8 shadow-[8px_8px_0px_#060E1C] space-y-4">
                 <h3 className="text-xl font-black text-dark uppercase tracking-tight">Session Info:</h3>
                 <div className="p-4 bg-white border-[3px] border-dark rounded-2xl">
                    <p className="text-[10px] font-black text-dark/30 uppercase tracking-widest mb-1">Time</p>
                    <p className="font-bold text-dark">{new Date(nextLesson.scheduledStartAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                 </div>
              </div>
           </div>
        </div>
      ) : (
        <div className="bg-white border-[6px] border-dark rounded-[60px] p-20 shadow-[20px_20px_0px_#060E1C] text-center space-y-10 animate-in zoom-in-95 duration-500">
           <div className="h-32 w-32 rounded-full bg-green-100 border-[4px] border-dark flex items-center justify-center text-6xl mx-auto animate-bounce">
              👨‍🏫
           </div>
           <div className="space-y-4">
              <h2 className="text-5xl font-black text-dark tracking-tight">Your Tutor is Ready!</h2>
              <p className="text-2xl font-bold text-dark/60 italic">The classroom door is open. Step inside!</p>
           </div>
           
           <div className="flex flex-wrap items-center justify-center gap-4">
              {joinUrl && (
                <a
                  href={joinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-4 px-10 py-5 bg-emerald-400 text-dark border-[4px] border-dark rounded-[28px] font-black uppercase text-lg tracking-widest shadow-[8px_8px_0px_#000] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none transition-all"
                >
                  <Video className="h-8 w-8" /> Open Google Meet
                </a>
              )}
              <Link
                href={`/dash/student/live/classroom?lessonId=${nextLesson.id}`}
                className="inline-flex items-center gap-4 px-10 py-5 bg-red-600 text-white border-[4px] border-dark rounded-[28px] font-black uppercase text-lg tracking-widest shadow-[8px_8px_0px_#000] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none transition-all"
              >
                 <PlayCircle className="h-8 w-8" /> Join Interactive Room
              </Link>
           </div>
        </div>
      )}
    </div>
  );
}
