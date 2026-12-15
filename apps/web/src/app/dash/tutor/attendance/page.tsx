'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { toast } from '@/lib/toast';
import {
  CheckSquare,
  Users,
  Calendar,
  Clock,
  Sparkles,
  UserCheck,
  UserX,
  Save,
  ArrowLeft,
} from 'lucide-react';
import Link from 'next/link';

interface StudentRosterItem {
  id: string;
  name: string;
  gradeBand: string;
  avatarEmoji: string;
  status: 'present' | 'absent' | 'late' | 'excused';
  note?: string;
}

interface LessonOption {
  id: string;
  class_id: string;
  title: string;
  scheduled_start_at: string;
  status: string;
}

export default function TutorAttendancePage() {
  const [lessons, setLessons] = useState<LessonOption[]>([]);
  const [classNameMap, setClassNameMap] = useState<Record<string, { name: string; gradeName: string }>>({});
  const [rosterByClass, setRosterByClass] = useState<Record<string, Array<{ studentId: string; name: string }>>>({});
  const [selectedLessonId, setSelectedLessonId] = useState<string>('');
  const [lessonDate, setLessonDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [students, setStudents] = useState<StudentRosterItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let active = true;
    const loadRoster = async () => {
      setLoading(true);
      try {
        const res = await fetch('/api/tutor/attendance');
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Failed to load classes');

        const cMap: Record<string, { name: string; gradeName: string }> = {};
        for (const c of json.classes ?? []) {
          cMap[c.id] = { name: c.name, gradeName: c.gradeName || 'Enrolled' };
        }
        const rMap: Record<string, Array<{ studentId: string; name: string }>> = {};
        for (const e of json.enrollments ?? []) {
          if (!rMap[e.classId]) rMap[e.classId] = [];
          rMap[e.classId].push({ studentId: e.studentId, name: e.name });
        }

        const loadedLessons: LessonOption[] = json.lessons ?? [];
        if (active) {
          setClassNameMap(cMap);
          setRosterByClass(rMap);
          setLessons(loadedLessons);
          if (loadedLessons[0]?.id) {
            setSelectedLessonId(loadedLessons[0].id);
          }
        }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Unable to load scheduled classes');
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadRoster();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedLessonId) {
      setStudents([]);
      return;
    }
    const lesson = lessons.find((l) => l.id === selectedLessonId);
    if (!lesson) return;
    const classMeta = classNameMap[lesson.class_id];
    const enrolled = rosterByClass[lesson.class_id] ?? [];

    let active = true;
    const loadExistingAttendance = async () => {
      try {
        const res = await fetch(`/api/tutor/attendance?lessonId=${encodeURIComponent(selectedLessonId)}`);
        const json = await res.json();
        const existingMap = new Map<string, string>();
        for (const row of json.attendance ?? []) {
          existingMap.set(row.student_user_id, row.status);
        }
        if (active) {
          setStudents(
            enrolled.map((st, idx) => ({
              id: st.studentId,
              name: st.name,
              gradeBand: classMeta?.gradeName || 'Enrolled',
              avatarEmoji: idx % 2 === 0 ? '👦🏾' : '👧🏾',
              status: (existingMap.get(st.studentId) as StudentRosterItem['status']) || 'present',
            })),
          );
        }
      } catch {
        if (active) {
          setStudents(
            enrolled.map((st, idx) => ({
              id: st.studentId,
              name: st.name,
              gradeBand: classMeta?.gradeName || 'Enrolled',
              avatarEmoji: idx % 2 === 0 ? '👦🏾' : '👧🏾',
              status: 'present',
            })),
          );
        }
      }
    };
    void loadExistingAttendance();
    return () => {
      active = false;
    };
  }, [selectedLessonId, lessons, classNameMap, rosterByClass]);

  const selectedLesson = lessons.find((l) => l.id === selectedLessonId) || null;

  const handleStatusChange = (studentId: string, newStatus: 'present' | 'absent' | 'late' | 'excused') => {
    setStudents((prev) =>
      prev.map((s) => (s.id === studentId ? { ...s, status: newStatus } : s))
    );
  };

  const handleMarkAllPresent = () => {
    setStudents((prev) => prev.map((s) => ({ ...s, status: 'present' })));
    toast.success('Marked all enrolled students as Present.');
  };

  const handleSaveAttendance = async () => {
    if (!selectedLesson || students.length === 0) {
      toast.error('Select a scheduled session with enrolled learners first.');
      return;
    }
    setIsSaving(true);
    try {
      const res = await fetch('/api/tutor/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lessonId: selectedLesson.id,
          date: lessonDate,
          records: students.map((s) => ({
            studentId: s.id,
            status: s.status,
            note: s.note,
          })),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to save attendance');
      toast.success(`Saved attendance for ${selectedLesson.title}!`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Unable to save attendance.');
    } finally {
      setIsSaving(false);
    }
  };

  const presentCount = students.filter((s) => s.status === 'present').length;
  const lateCount = students.filter((s) => s.status === 'late').length;
  const absentCount = students.filter((s) => s.status === 'absent').length;
  const attendanceRate = students.length > 0 ? Math.round(((presentCount + lateCount) / students.length) * 100) : 0;

  return (
    <div className="w-full max-w-7xl mx-auto p-4 sm:p-6 md:p-8 space-y-8 pb-32">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-[4px] border-black bg-white p-6 rounded-[24px] shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
        <div>
          <Link
            href="/dash/tutor"
            className="inline-flex items-center gap-2 text-sm font-bold text-gray-700 hover:text-black mb-2 hover:underline"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Tutor Dashboard
          </Link>
          <div className="flex items-center gap-3">
            <span className="p-3 bg-emerald-300 border-[3px] border-black rounded-xl shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
              <CheckSquare className="w-7 h-7 text-black" />
            </span>
            <div>
              <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tight text-black">
                Tutor Attendance Register
              </h1>
              <p className="text-sm font-bold text-gray-700">
                Mark learner presence for your live scheduled sessions and save to student records.
              </p>
            </div>
          </div>
        </div>

        {/* Quick Batch Action */}
        <div className="flex items-center gap-3">
          <Button
            onClick={handleMarkAllPresent}
            disabled={students.length === 0}
            className="bg-yellow-300 hover:bg-yellow-400 text-black border-[3px] border-black font-black text-sm px-4 py-3 rounded-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-y-1 hover:shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] transition-all disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4 mr-2" /> Mark All Present
          </Button>
          <Button
            onClick={handleSaveAttendance}
            isLoading={isSaving}
            disabled={!selectedLesson || students.length === 0}
            className="bg-emerald-400 hover:bg-emerald-500 text-black border-[3px] border-black font-black text-sm px-6 py-3 rounded-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-y-1 hover:shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] transition-all disabled:opacity-50"
          >
            <Save className="w-4 h-4 mr-2" /> Save Register
          </Button>
        </div>
      </div>

      {/* Class & Date Selector Bar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-2 border-[4px] border-black bg-blue-100 p-5 rounded-[20px] shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Users className="w-6 h-6 text-black" />
            <div>
              <p className="text-xs font-black uppercase text-gray-600">Select Scheduled Session</p>
              <select
                value={selectedLessonId}
                onChange={(e) => setSelectedLessonId(e.target.value)}
                disabled={lessons.length === 0}
                className="font-black text-base sm:text-lg bg-white border-[3px] border-black rounded-xl px-3 py-1.5 mt-1 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] focus:outline-none cursor-pointer"
              >
                {lessons.length === 0 ? (
                  <option value="">No scheduled sessions yet</option>
                ) : (
                  lessons.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.title} ({new Date(l.scheduled_start_at).toLocaleDateString()})
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>
          <div className="flex items-center gap-2 text-sm font-bold bg-white border-[2px] border-black px-3 py-1.5 rounded-lg shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
            <Clock className="w-4 h-4 text-purple-600" />
            <span>
              {selectedLesson
                ? new Date(selectedLesson.scheduled_start_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                : 'No time set'}
            </span>
          </div>
        </div>

        {/* Date Selection */}
        <div className="border-[4px] border-black bg-pink-100 p-5 rounded-[20px] shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] flex items-center gap-3">
          <Calendar className="w-6 h-6 text-black" />
          <div className="w-full">
            <p className="text-xs font-black uppercase text-gray-600">Session Date</p>
            <input
              type="date"
              value={lessonDate}
              onChange={(e) => setLessonDate(e.target.value)}
              className="w-full font-black text-base bg-white border-[3px] border-black rounded-xl px-3 py-1 mt-1 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Attendance KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="border-[3px] border-black bg-white p-4 rounded-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] flex items-center justify-between">
          <div>
            <p className="text-xs font-black uppercase text-gray-500">Present</p>
            <p className="text-3xl font-black text-emerald-600">{presentCount}</p>
          </div>
          <span className="p-2 bg-emerald-100 border-[2px] border-black rounded-lg">
            <UserCheck className="w-5 h-5 text-emerald-600" />
          </span>
        </div>

        <div className="border-[3px] border-black bg-white p-4 rounded-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] flex items-center justify-between">
          <div>
            <p className="text-xs font-black uppercase text-gray-500">Late</p>
            <p className="text-3xl font-black text-yellow-600">{lateCount}</p>
          </div>
          <span className="p-2 bg-yellow-100 border-[2px] border-black rounded-lg">
            <Clock className="w-5 h-5 text-yellow-600" />
          </span>
        </div>

        <div className="border-[3px] border-black bg-white p-4 rounded-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] flex items-center justify-between">
          <div>
            <p className="text-xs font-black uppercase text-gray-500">Absent</p>
            <p className="text-3xl font-black text-red-600">{absentCount}</p>
          </div>
          <span className="p-2 bg-red-100 border-[2px] border-black rounded-lg">
            <UserX className="w-5 h-5 text-red-600" />
          </span>
        </div>

        <div className="border-[3px] border-black bg-white p-4 rounded-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] flex items-center justify-between">
          <div>
            <p className="text-xs font-black uppercase text-gray-500">Presence Rate</p>
            <p className="text-3xl font-black text-black">{attendanceRate}%</p>
          </div>
          <span className="p-2 bg-purple-100 border-[2px] border-black rounded-lg">
            <Sparkles className="w-5 h-5 text-purple-600" />
          </span>
        </div>
      </div>

      {/* Attendance Roster Table */}
      <Card className="border-[4px] border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] bg-white overflow-hidden rounded-[24px]">
        <CardHeader className="bg-yellow-200 border-b-[4px] border-black p-5 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-xl font-black uppercase text-black">
              Enrolled Learner Presence ({students.length})
            </CardTitle>
            <p className="text-xs font-bold text-gray-700">Click a status pill to mark presence instantly.</p>
          </div>
        </CardHeader>
        <CardContent className="p-0 divide-y-[3px] divide-black">
          {loading ? (
            <div className="p-8 text-center font-bold text-gray-500">Loading your scheduled sessions...</div>
          ) : students.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <p className="text-base font-black text-dark/70">No Enrolled Students for This Session Yet</p>
              <p className="text-xs font-bold text-dark/50">
                Schedule a live session in Live Schedule first; enrolled students will appear here automatically.
              </p>
            </div>
          ) : (
            students.map((student) => (
              <div
                key={student.id}
                className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className="text-3xl p-2 bg-slate-100 border-[2px] border-black rounded-xl shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                    {student.avatarEmoji}
                  </span>
                  <div>
                    <h3 className="text-lg font-black text-black">{student.name}</h3>
                    <span className="text-xs font-bold text-gray-600 bg-gray-100 border border-black px-2 py-0.5 rounded">
                      {student.gradeBand}
                    </span>
                  </div>
                </div>

                {/* Status Buttons */}
                <div className="flex items-center gap-2 flex-wrap">
                  {(['present', 'late', 'absent', 'excused'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => handleStatusChange(student.id, st)}
                      className={`px-3 py-1.5 rounded-lg border-[2px] border-black text-xs font-black uppercase transition-all ${
                        student.status === st
                          ? st === 'present'
                            ? 'bg-emerald-400 text-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] -translate-y-0.5'
                            : st === 'late'
                              ? 'bg-yellow-400 text-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] -translate-y-0.5'
                              : st === 'absent'
                                ? 'bg-red-400 text-white shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] -translate-y-0.5'
                                : 'bg-blue-400 text-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] -translate-y-0.5'
                          : 'bg-white text-gray-600 hover:bg-slate-100'
                      }`}
                    >
                      {st === 'present' ? '🟢 Present' : st === 'late' ? '🟡 Late' : st === 'absent' ? '🔴 Absent' : '🔵 Excused'}
                    </button>
                  ))}
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
