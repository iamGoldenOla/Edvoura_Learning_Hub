'use client';

import { useState } from 'react';
import EdinaVirtualClassroom from '@/components/dashboards/student/EdinaVirtualClassroom';
import EdinaVirtualClassV2 from '@/components/dashboards/student/EdinaVirtualClassV2';

interface VirtualClassHubClientProps {
  enableV2: boolean;
  initialTopic: string;
  initialSubject: string;
  initialNoteId: string;
  initialTerm?: number;
  initialWeek?: number;
  studentName: string;
  studentAvatarSrc: string | null;
  gradeLevelName: string;
  gradeLevelCode: string;
  learnerTrack: string | null;
  initialSp: number;
  initialStreak: number;
}

export default function VirtualClassHubClient(props: VirtualClassHubClientProps) {
  const [mode, setMode] = useState<'snap_v2' | 'classic'>(props.enableV2 ? 'snap_v2' : 'classic');

  if (!props.enableV2) {
    return (
      <EdinaVirtualClassroom
        initialTopic={props.initialTopic}
        initialSubject={props.initialSubject}
        initialNoteId={props.initialNoteId}
        initialTerm={props.initialTerm}
        initialWeek={props.initialWeek}
        studentName={props.studentName}
        studentAvatarSrc={props.studentAvatarSrc}
        gradeLevel={props.gradeLevelName}
        learnerTrack={props.learnerTrack}
        initialSp={props.initialSp}
        initialStreak={props.initialStreak}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-[2.5px] border-dark bg-white px-4 py-2.5 shadow-[4px_4px_0px_#060E1C]">
        <span className="text-xs font-black uppercase tracking-wider text-dark/70">
          Classroom Mode
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMode('snap_v2')}
            className={`rounded-xl border-2 border-dark px-3 py-1.5 text-xs font-black cursor-pointer ${
              mode === 'snap_v2' ? 'bg-yellow text-dark' : 'bg-off-white text-dark/75'
            }`}
          >
            SNAP Virtual Class (Edina)
          </button>
          <button
            type="button"
            onClick={() => setMode('classic')}
            className={`rounded-xl border-2 border-dark px-3 py-1.5 text-xs font-black cursor-pointer ${
              mode === 'classic' ? 'bg-yellow text-dark' : 'bg-off-white text-dark/75'
            }`}
          >
            Classic 8-Stop Studio
          </button>
        </div>
      </div>

      {mode === 'snap_v2' ? (
        <EdinaVirtualClassV2
          initialTopic={props.initialTopic}
          initialSubject={props.initialSubject}
          gradeLevelName={props.gradeLevelName}
          gradeLevelCode={props.gradeLevelCode}
          studentName={props.studentName}
          learnerTrack={props.learnerTrack}
        />
      ) : (
        <EdinaVirtualClassroom
          initialTopic={props.initialTopic}
          initialSubject={props.initialSubject}
          initialNoteId={props.initialNoteId}
          initialTerm={props.initialTerm}
          initialWeek={props.initialWeek}
          studentName={props.studentName}
          studentAvatarSrc={props.studentAvatarSrc}
          gradeLevel={props.gradeLevelName}
          learnerTrack={props.learnerTrack}
          initialSp={props.initialSp}
          initialStreak={props.initialStreak}
        />
      )}
    </div>
  );
}
