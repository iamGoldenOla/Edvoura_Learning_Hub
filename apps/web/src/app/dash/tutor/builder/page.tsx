"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  FileUp,
  NotebookPen,
  Star,
  Target,
  Trash2,
  Edit3,
  ArrowRight,
  Sparkles,
  Eye,
  Download,
  BookOpen,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { createClient } from "@/utils/supabase/client";
import { createQuizOrResource, createScopedAssignmentAction, deleteAssignment, deleteQuiz, deleteResource, updateAssignment } from "./actions";
import { PDFViewerModal } from "@/components/ui/PDFViewerModal";
import { ComprehensionLibrary } from "./ComprehensionLibrary";
import AIContentPreview from "@/components/dashboards/ai/AIContentPreview";

type SubjectOption = {
  id: string;
  name: string;
};

type GradeOption = {
  id: string;
  code: string;
  display_name: string;
};

type PupilOption = {
  id: string;
  fullName: string;
  gradeCode: string | null;
  gradeName: string | null;
};

const cleanFileName = (name: string) => {
  return name.replace(/^\d+-\d+-/, "").replace(/^\d+-/, "");
};

type AssignmentRow = {
  id: string;
  title: string;
  due_at: string | null;
  status: string;
  classes:
    | {
        title: string;
        subject_id: string;
      }
    | Array<{
        title: string;
        subject_id: string;
      }>
    | null;
};

type AssignmentCard = {
  id: string;
  title: string;
  instructions?: string | null;
  className: string;
  due: string;
  status: string;
  resources: Array<{
    id: string;
    fileName: string;
  }>;
};

type QuizRow = {
  id: string;
  title: string;
  instructions: string | null;
  time_limit_minutes: number | null;
  status: string | null;
  classes:
    | {
        title: string;
      }
    | Array<{
        title: string;
      }>
    | null;
};

type QuizCard = {
  id: string;
  title: string;
  instructions: string;
  className: string;
  timeLimitLabel: string;
  status: string;
};

type ResourceEventRow = {
  id: string;
  created_at: string;
  assignment_id?: string | null;
  payload:
    | {
        title?: string;
        description?: string | null;
        assignment_id?: string | null;
      }
    | null;
  classes:
    | {
        title: string;
      }
    | Array<{
        title: string;
      }>
    | null;
};

type ResourceCard = {
  id: string;
  title: string;
  description: string;
  className: string;
  createdLabel: string;
  files?: Array<{
    id: string;
    fileName: string;
    downloadUrl: string | null;
  }>;
};

const TOOL_OPTIONS = [
  "assignment",
  "offline-activity",
  "quiz",
  "resources",
  "spelling-bee",
  "ai-generator",
  "comprehension",
] as const;

type BuilderTool = (typeof TOOL_OPTIONS)[number];

const formatDueLabel = (value: string | null) => {
  if (!value) {
    return "No due date";
  }

  return new Date(value).toLocaleString([], {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const getRelatedClass = (entry: AssignmentRow) => {
  if (!entry.classes) {
    return null;
  }

  return Array.isArray(entry.classes)
    ? (entry.classes[0] ?? null)
    : entry.classes;
};

const getToolFromSearchParam = (value: string | null): BuilderTool =>
  TOOL_OPTIONS.includes((value ?? "") as BuilderTool)
    ? ((value ?? "assignment") as BuilderTool)
    : "assignment";

const formatCreatedLabel = (value: string) =>
  new Date(value).toLocaleString([], {
    dateStyle: "medium",
    timeStyle: "short",
  });

export default function TutorBuilderPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectTool = getToolFromSearchParam(searchParams.get("tool"));

  const [activeTool, setActiveTool] = useState<BuilderTool>(preselectTool);
  const [feedback, setFeedback] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSavingAssignment, setIsSavingAssignment] = useState(false);

  const [subjects, setSubjects] = useState<SubjectOption[]>([]);
  const [gradeLevels, setGradeLevels] = useState<GradeOption[]>([]);
  const [pupils, setPupils] = useState<PupilOption[]>([]);
  const [assignments, setAssignments] = useState<AssignmentCard[]>([]);
  const [quizzes, setQuizzes] = useState<QuizCard[]>([]);
  const [resources, setResources] = useState<ResourceCard[]>([]);
  const [activePdfUrl, setActivePdfUrl] = useState<string | null>(null);
  const [activePdfTitle, setActivePdfTitle] = useState<string>('');

  const [showAssignmentForm, setShowAssignmentForm] = useState(true);
  const [editingAssignmentId, setEditingAssignmentId] = useState<string | null>(null);
  const [formTitle, setFormTitle] = useState("");
  const [formSubject, setFormSubject] = useState("");
  const [formGradeCode, setFormGradeCode] = useState("");
  const [formTargetStudentId, setFormTargetStudentId] = useState("");
  const [formDueAt, setFormDueAt] = useState("");
  const [formInstructions, setFormInstructions] = useState("");
  const [formResourceName, setFormResourceName] = useState("");
  const [formResourceFile, setFormResourceFile] = useState<File | null>(null);
  const [formResourceFiles, setFormResourceFiles] = useState<File[]>([]);

  const [userId, setUserId] = useState("");

  // Edvoura AI Form State
  const [aiType, setAiType] = useState("lesson_note");
  const [aiTopic, setAiTopic] = useState("");
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [aiResult, setAiResult] = useState<unknown>(null);
  const [aiContentId, setAiContentId] = useState<string | null>(null);
  const [isPublishingAi, setIsPublishingAi] = useState(false);
  const aiFeedbackTone =
    feedback.startsWith("SUCCESS") || feedback.toLowerCase().includes("successful")
      ? "success"
      : feedback.toLowerCase().includes("failed") || feedback.toLowerCase().includes("error")
        ? "error"
        : "info";

  useEffect(() => {
    setActiveTool(preselectTool);
    if (searchParams.get("warmup") === "1") {
      setShowAssignmentForm(true);
      setFormTitle((prev) => prev || "Quick 3-Question Live Class Warmup");
      setFormInstructions((prev) =>
        prev ||
        "1. Define today's key concept in your own words.\n2. Solve or give one concrete example.\n3. Identify one common mistake to avoid."
      );
    }
  }, [preselectTool, searchParams]);

  useEffect(() => {
    if (preselectTool === "ai-generator") {
      router.replace("/dash/tutor/ai");
    }
  }, [preselectTool, router]);

  const loadBuilderData = async () => {
    const supabase = createClient();
    setIsLoading(true);

    const membership = await supabase.rpc("sync_current_user_membership");
    if (
      membership.error &&
      !/function .*sync_current_user_membership/i.test(membership.error.message)
    ) {
      setFeedback(membership.error.message);
      setIsLoading(false);
      return;
    }

    const resolvedUserId = membership.data?.user_id ?? "";
    if (resolvedUserId) {
      setUserId(resolvedUserId);
    }

    const [
      { data: subjectRows, error: subjectsError },
      { data: gradeRows, error: gradesError },
      { data: assignmentRows, error: assignmentsError },
      { data: quizRows, error: quizzesError },
      { data: resourceRows, error: resourcesError },
    ] = await Promise.all([
      supabase
        .from("subjects")
        .select("id, name")
        .eq("is_active", true)
        .order("name"),
      supabase
        .from("grade_levels")
        .select("id, code, display_name")
        .order("numeric_level"),
      supabase
        .from("assignments")
        .select("id, title, due_at, status, classes!inner(title, subject_id)")
        .neq("status", "archived")
        .order("created_at", { ascending: false }),
      supabase
        .from("quizzes")
        .select("id, title, instructions, time_limit_minutes, status, classes!inner(title)")
        .order("created_at", { ascending: false }),
      resolvedUserId
        ? supabase
            .from("learning_activity_events")
            .select("id, created_at, payload, classes(title), assignment_id")
            .eq("event_type", "lesson_resource_uploaded")
            .eq("actor_user_id", resolvedUserId)
            .order("created_at", { ascending: false })
        : Promise.resolve({
            data: [] as ResourceEventRow[],
            error: null,
          }),
    ]);

    if (subjectsError || gradesError || assignmentsError || quizzesError || resourcesError) {
      setFeedback(
        subjectsError?.message ??
          gradesError?.message ??
          assignmentsError?.message ??
          quizzesError?.message ??
          resourcesError?.message ??
          "Unable to load builder data.",
      );
      setIsLoading(false);
      return;
    }

    setSubjects(subjectRows ?? []);
    setGradeLevels(gradeRows ?? []);

    const { data: pupilRows } = await supabase
      .from("student_profiles")
      .select(`
        user_id,
        grade_level_id,
        grade_levels (code, display_name)
      `);

    const pupilUserIds = (pupilRows || []).map((r) => r.user_id).filter(Boolean);
    const { data: pupilProfiles } = pupilUserIds.length
      ? await supabase.from("profiles").select("id, full_name").in("id", pupilUserIds)
      : { data: [] };

    const nameMap = new Map((pupilProfiles || []).map((p) => [p.id, p.full_name]));

    const mappedPupils: PupilOption[] = (pupilRows || []).map((row: any) => {
      const g = Array.isArray(row.grade_levels) ? row.grade_levels[0] : row.grade_levels;
      const name = nameMap.get(row.user_id) || "Student";
      return {
        id: row.user_id,
        fullName: name,
        gradeCode: g?.code ?? null,
        gradeName: g?.display_name ?? null,
      };
    }).filter((p) => p.fullName && p.fullName !== "Student");

    setPupils(mappedPupils);

    const subjectById = new Map(
      (subjectRows ?? []).map((entry) => [entry.id, entry.name]),
    );
    const assignmentIds = ((assignmentRows ?? []) as AssignmentRow[]).map(
      (entry) => entry.id,
    );
    const resourceAssignmentIds = ((resourceRows ?? []) as ResourceEventRow[]).map(
      (entry) => entry.assignment_id || (entry.payload as any)?.assignment_id
    ).filter(Boolean);
    
    const allAssignmentIds = [...new Set([...assignmentIds, ...resourceAssignmentIds])];

    const { data: assignmentFilesRows } = allAssignmentIds.length
      ? await supabase
          .from("assignment_files")
          .select("id, assignment_id, bucket_id, object_path")
          .in("assignment_id", allAssignmentIds)
      : {
          data: [] as Array<{
            id: string;
            assignment_id: string;
            bucket_id: string;
            object_path: string;
          }>,
        };

    const filesWithUrls = assignmentFilesRows && assignmentFilesRows.length > 0
      ? await Promise.all(
          assignmentFilesRows.map(async (file) => {
            const { data } = await supabase.storage
              .from(file.bucket_id)
              .createSignedUrl(file.object_path, 3600);
            return {
              id: file.id,
              assignment_id: file.assignment_id,
              fileName: file.object_path.split("/").pop() ?? file.object_path,
              downloadUrl: data?.signedUrl ?? null,
            };
          })
        )
      : [];

    const filesByAssignmentId = new Map<
      string,
      Array<{ id: string; fileName: string; downloadUrl: string | null }>
    >();
    filesWithUrls.forEach((file) => {
      const current = filesByAssignmentId.get(file.assignment_id) ?? [];
      current.push({
        id: file.id,
        fileName: file.fileName,
        downloadUrl: file.downloadUrl,
      });
      filesByAssignmentId.set(file.assignment_id, current);
    });

    const normalizedAssignments = (
      (assignmentRows ?? []) as AssignmentRow[]
    ).map((entry) => {
      const relatedClass = getRelatedClass(entry);

      return {
        id: entry.id,
        title: entry.title,
        className:
          relatedClass?.title ??
          (relatedClass?.subject_id
            ? (subjectById.get(relatedClass.subject_id) ?? "Untitled class")
            : "Untitled class"),
        due: formatDueLabel(entry.due_at),
        status: entry.status,
        resources: filesByAssignmentId.get(entry.id) ?? [],
      };
    });

    setAssignments(normalizedAssignments);
    setQuizzes(
      ((quizRows ?? []) as QuizRow[]).map((entry) => {
        const relatedClass = entry.classes
          ? Array.isArray(entry.classes)
            ? (entry.classes[0] ?? null)
            : entry.classes
          : null;

        return {
          id: entry.id,
          title: entry.title,
          instructions: entry.instructions?.trim() || "No instructions added yet.",
          className: relatedClass?.title ?? "Unassigned class",
          timeLimitLabel: entry.time_limit_minutes ? `${entry.time_limit_minutes} mins` : "No time limit",
          status: entry.status ?? "published",
        };
      }),
    );
    setResources(
      ((resourceRows ?? []) as ResourceEventRow[]).map((entry) => {
        const relatedClass = entry.classes
          ? Array.isArray(entry.classes)
            ? (entry.classes[0] ?? null)
            : entry.classes
          : null;

        const assignmentId = entry.assignment_id || (entry.payload as any)?.assignment_id;
        const files = assignmentId ? filesByAssignmentId.get(assignmentId) ?? [] : [];

        return {
          id: entry.id,
          title: entry.payload?.title?.trim() || "Untitled resource",
          description: entry.payload?.description?.trim() || "No description supplied.",
          className: relatedClass?.title ?? "General library",
          createdLabel: formatCreatedLabel(entry.created_at),
          files,
        };
      }),
    );

    if (subjectRows?.[0]?.name) {
      setFormSubject((prev) => prev || subjectRows[0].name);
    }

    if (gradeRows?.[0]?.code) {
      setFormGradeCode((prev) => prev || gradeRows[0].code);
    }

    setIsLoading(false);
  };

  useEffect(() => {
    void loadBuilderData();
    // loadBuilderData is intentionally run once on mount for the initial dashboard hydration.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const runAiGeneration = async () => {
    if (!aiTopic.trim() || !formSubject || !formGradeCode) {
      setFeedback("Topic, subject, and grade are required for AI generation.");
      return;
    }

    setIsGeneratingAi(true);
    setAiResult(null);
    setAiContentId(null);
    setFeedback("Edvoura AI is composing your content...");

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 45000);
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          contentType: aiType,
          topic: aiTopic.trim(),
          subject: formSubject,
          gradeLevel: formGradeCode,
        }),
      });
      clearTimeout(timeoutId);
      const data = await res.json();

      if (res.ok) {
        setAiResult(data.content ?? null);
        setAiContentId(data.record?.id || null);
        if (data.warning) {
          setFeedback(`${data.warning}. You can still review the generated content below.`);
        } else if (!data.record?.id) {
          setFeedback("AI generation successful. Preview is available below, but draft save is pending.");
        } else {
          setFeedback("AI generation successful. Review and publish to students below.");
        }
        return;
      }

      if (data.content) {
        setAiResult(data.content);
      }
      const detail = data.detail ? ` ${data.detail}` : "";
      const attempts = data.attempts ? ` Attempts: ${data.attempts}.` : "";
      setFeedback(`${data.error || "Failed to generate content."}${detail}${attempts}`);
    } catch (err: unknown) {
      const message =
        err instanceof Error && err.name === "AbortError"
          ? "AI request timed out. Try a shorter topic title or retry."
          : err instanceof Error
            ? err.message
            : "Unknown error occurred.";
      setFeedback(message);
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const publishAiContent = async () => {
    if (!aiContentId) {
      setFeedback("Generate content first before publishing.");
      return;
    }

    setIsPublishingAi(true);
    setFeedback("Publishing content to student dashboards...");

    try {
      const res = await fetch("/api/ai/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contentId: aiContentId }),
      });
      const data = await res.json();

      if (res.ok) {
        setFeedback("SUCCESS: Content is now live for students!");
        setAiResult(null);
        setAiContentId(null);
      } else {
        setFeedback(data.error || "Failed to publish content.");
      }
    } catch (err: unknown) {
      setFeedback(
        err instanceof Error ? err.message : "Unknown error during publish.",
      );
    } finally {
      setIsPublishingAi(false);
    }
  };

  const builderStats = useMemo(
    () => ({
      assignments: String(assignments.length),
      quizzes: String(quizzes.length),
      resources: String(resources.length),
      gamification: String(
        assignments.filter((item) => item.title.startsWith("Spelling Bee:")).length,
      ),
    }),
    [assignments, quizzes.length, resources.length],
  );

  const showCreateForm = activeTool !== "ai-generator";
  const livePanelTitle =
    activeTool === "assignment"
      ? "Live Assignment Builder"
      : activeTool === "offline-activity"
        ? "Offline 1-on-1 Class Notes & Activities"
        : activeTool === "quiz"
          ? "Quiz & Test Builder"
          : activeTool === "resources"
            ? "Lesson Resource Library"
            : activeTool === "spelling-bee"
              ? "Spelling Bee Challenge"
              : "Edvoura AI Generator";
  const standardAssignments = assignments.filter(
    (item) => !item.title.startsWith("Spelling Bee:"),
  );
  const spellingBeeAssignments = assignments.filter((item) =>
    item.title.startsWith("Spelling Bee:"),
  );

  return (
    <div className="mx-auto w-full min-w-0 max-w-[1680px] space-y-8 sm:space-y-10 pb-24">
      <section className="border-[3px] sm:border-[4px] border-dark rounded-[20px] sm:rounded-[28px] bg-white shadow-[4px_4px_0px_#060E1C] sm:shadow-[10px_10px_0px_#060E1C] overflow-hidden min-w-0">
        {/* Header */}
        <div className="p-5 sm:p-8 md:p-12 border-b-[3px] sm:border-b-[4px] border-dark bg-yellow/20">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 sm:gap-8 min-w-0">
            <div className="space-y-3 min-w-0 w-full">
              <span className="inline-flex items-center justify-center text-center gap-2 px-3 sm:px-4 py-1.5 sm:py-2 border-[2px] sm:border-[3px] border-dark bg-white text-[9px] sm:text-[10px] tracking-[0.1em] sm:tracking-[0.2em] font-black shadow-[3px_3px_0px_#060E1C] sm:shadow-[4px_4px_0px_#060E1C] break-words max-w-full">
                CONTENT STUDIO
              </span>
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight leading-[0.92] text-dark break-words">
                Assignments & Quizzes
              </h1>
              <p className="text-sm md:text-base font-semibold normal-case text-dark/70 max-w-xl break-words">
                Create engaging learning content and publish it directly to your
                enrolled students.
              </p>
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-8 md:p-12 space-y-6 sm:space-y-8 min-w-0">
          {feedback ? (
            <section className="rounded-[20px] sm:rounded-xl border-[3px] border-dark bg-blue-100 p-4 text-sm text-dark font-black shadow-[4px_4px_0px_#060E1C] sm:shadow-[5px_5px_0px_#060E1C] break-words">
              {feedback}
            </section>
          ) : null}

          <section className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 lg:grid-cols-4 min-w-0">
            <ToolCard
              title="Offline 1-on-1 Notes"
              subtitle="Recaps & worked PDFs for pupils"
              icon={NotebookPen}
              active={activeTool === "offline-activity"}
              onClick={() => {
                setActiveTool("offline-activity");
                setShowAssignmentForm(true);
              }}
            />
            <ToolCard
              title="Assignments"
              subtitle="Send tasks to students"
              icon={NotebookPen}
              active={activeTool === "assignment"}
              onClick={() => setActiveTool("assignment")}
            />
            <ToolCard
              title="Quizzes & Tests"
              subtitle="Auto-graded assessments"
              icon={Target}
              active={activeTool === "quiz"}
              onClick={() => setActiveTool("quiz")}
            />
            <ToolCard
              title="Class Resources"
              subtitle="Share general files"
              icon={FileUp}
              active={activeTool === "resources"}
              onClick={() => setActiveTool("resources")}
            />
            <ToolCard
              title="Spelling Bee"
              subtitle="Setup spelling challenges"
              icon={Star}
              active={activeTool === "spelling-bee"}
              onClick={() => setActiveTool("spelling-bee")}
            />
            <ToolCard
              title="Comprehension Library"
              subtitle="Pre-loaded reading texts"
              icon={BookOpen}
              active={activeTool === "comprehension"}
              onClick={() => {
                setActiveTool("comprehension");
                setShowAssignmentForm(false);
              }}
            />
            <ToolCard
              title="AI Generator"
              subtitle="Generate notes & quizzes"
              icon={Sparkles}
              active={activeTool === "ai-generator"}
              onClick={() => router.push("/dash/tutor/ai")}
            />
          </section>

          <section className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-4 min-w-0">
            <Stat
              title="Active Assignments"
              value={builderStats.assignments}
              bgColor="bg-emerald-200"
            />
            <Stat
              title="Quiz / Test"
              value={builderStats.quizzes}
              bgColor="bg-blue-200"
            />
            <Stat
              title="Resources"
              value={builderStats.resources}
              bgColor="bg-amber-200"
            />
            <Stat
              title="Gamification"
              value={builderStats.gamification}
              bgColor="bg-rose-200"
            />
          </section>

          <section className="space-y-6 sm:space-y-8 min-w-0">
            <div className="space-y-6 min-w-0">
              <div className="border-[3px] border-dark rounded-[20px] sm:rounded-3xl bg-white shadow-[4px_4px_0px_#060E1C] sm:shadow-[8px_8px_0px_#060E1C] overflow-hidden min-w-0">
                <div className="p-5 sm:p-6 border-b-[3px] border-dark bg-off-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <h2 className="text-xl sm:text-2xl font-black text-dark tracking-tight break-words">
                    {livePanelTitle}
                  </h2>
                  {activeTool !== "ai-generator" ? (
                    <Button
                      className="w-full sm:w-auto bg-dark text-white border-[3px] border-dark font-black rounded-xl shadow-[3px_3px_0px_#F5C518] transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none active:scale-95 text-xs px-4 py-3 sm:py-2 flex justify-center"
                      onClick={() => setShowAssignmentForm((value) => !value)}
                    >
                      {showAssignmentForm
                        ? "Close Form"
                        : `New ${activeTool === "assignment" ? "Assignment" : activeTool === "quiz" ? "Quiz" : activeTool === "resources" ? "Resource" : "Challenge"}`}
                    </Button>
                  ) : null}
                </div>

                <div className="p-5 sm:p-6 space-y-6 min-w-0">
                  {showCreateForm && showAssignmentForm ? (
                    <div className="rounded-[20px] sm:rounded-2xl border-[3px] border-dark bg-blue-50 p-5 sm:p-6 shadow-[4px_4px_0px_#060E1C] sm:shadow-[5px_5px_0px_#060E1C] min-w-0">
                      <h3 className="text-lg sm:text-xl font-black text-dark tracking-tight break-words">
                        {activeTool === "offline-activity"
                          ? "Upload Offline 1-on-1 Class Notes & Worked Solutions"
                          : `Create ${activeTool === "assignment" ? "Assignment" : activeTool === "quiz" ? "Quiz" : activeTool === "resources" ? "Resource" : "Spelling Bee Challenge"}`}
                      </h3>
                      {activeTool === "offline-activity" && (
                        <p className="text-xs font-bold text-dark/70 mt-1 mb-2">
                          Upload lesson recaps, worked solutions, and PDF materials from 1-on-1 tutoring sessions with any pupil. This goes directly to that pupil&apos;s Lesson Notes &amp; Library (NOT homework).
                        </p>
                      )}
                      <div className="mt-6 space-y-4">
                        <input
                          value={formTitle}
                          onChange={(event) => setFormTitle(event.target.value)}
                          placeholder={
                            activeTool === "offline-activity"
                              ? "e.g. Offline Class Recap: Long Division & Word Problems"
                              : activeTool === "quiz"
                                ? "Quiz title"
                                : activeTool === "resources"
                                  ? "Resource or reading material name"
                                  : "Assignment title"
                          }
                          className="w-full rounded-xl border-[3px] border-dark bg-white px-4 py-3 text-sm font-bold text-dark outline-none transition-all focus:border-yellow"
                        />

                        <div className="grid gap-4 md:grid-cols-2">
                          <select
                            value={formSubject}
                            onChange={(event) =>
                              setFormSubject(event.target.value)
                            }
                            className="w-full rounded-xl border-[3px] border-dark bg-white px-4 py-3 text-sm font-bold text-dark outline-none transition-all focus:border-yellow"
                          >
                            <option value="">Select subject</option>
                            {subjects.map((subject) => (
                              <option key={subject.id} value={subject.name}>
                                {subject.name}
                              </option>
                            ))}
                          </select>

                          <select
                            value={formGradeCode}
                            onChange={(event) =>
                              setFormGradeCode(event.target.value)
                            }
                            className="w-full rounded-xl border-[3px] border-dark bg-white px-4 py-3 text-sm font-bold text-dark outline-none transition-all focus:border-yellow"
                          >
                            <option value="">Select grade</option>
                            {gradeLevels.map((grade) => (
                              <option key={grade.id} value={grade.code}>
                                {grade.display_name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="rounded-xl border-[3px] border-dark bg-yellow/10 p-3.5 space-y-1">
                          <label className="block text-xs font-black uppercase tracking-wider text-dark/80">
                            Target Pupil (Optional)
                          </label>
                          <select
                            value={formTargetStudentId}
                            onChange={(event) => {
                              const selectedId = event.target.value;
                              setFormTargetStudentId(selectedId);
                              if (selectedId) {
                                const pupil = pupils.find((p) => p.id === selectedId);
                                if (pupil?.gradeCode) {
                                  setFormGradeCode(pupil.gradeCode);
                                }
                              }
                            }}
                            className="w-full rounded-lg border-[2px] border-dark bg-white px-3 py-2 text-xs font-bold text-dark outline-none focus:border-yellow cursor-pointer"
                          >
                            <option value="">Whole Class / All Grade Students</option>
                            {pupils.map((pupil) => (
                              <option key={pupil.id} value={pupil.id}>
                                {pupil.fullName} {pupil.gradeName ? `(${pupil.gradeName})` : ""}
                              </option>
                            ))}
                          </select>
                          <p className="text-[10px] text-dark/60 font-semibold">
                            Directly sends this tutorial / worksheet to the selected student&apos;s library and Notes hub.
                          </p>
                        </div>

                        {activeTool === "assignment" && (
                          <input
                            type="datetime-local"
                            value={formDueAt}
                            onChange={(event) =>
                              setFormDueAt(event.target.value)
                            }
                            className="w-full rounded-xl border-[3px] border-dark bg-white px-4 py-3 text-sm font-bold text-dark outline-none transition-all focus:border-yellow"
                          />
                        )}

                        {activeTool === "quiz" && (
                          <input type="number"
                            aria-label="Time limit (minutes, optional)" placeholder="Time limit (minutes, optional)"
                            className="w-full rounded-xl border-[3px] border-dark bg-white px-4 py-3 text-sm font-bold text-dark outline-none transition-all focus:border-yellow"
                            onChange={(e) => setFormDueAt(e.target.value)} // Reusing formDueAt for time limit
                          />
                        )}

                        <textarea
                          value={formInstructions}
                          onChange={(event) =>
                            setFormInstructions(event.target.value)
                          }
                          placeholder={
                            activeTool === "offline-activity"
                              ? "Tutor notes, recap summary, and worked instructions from the offline lesson..."
                              : activeTool === "resources"
                                ? "Resource description"
                                : "Instructions for students"
                          }
                          className="min-h-28 w-full rounded-xl border-[3px] border-dark bg-white px-4 py-3 text-sm font-bold text-dark outline-none transition-all focus:border-yellow"
                        />

                        <div className="rounded-xl border-[3px] border-dark bg-white p-4">
                          <div className="flex items-center justify-between mb-2">
                            <p className="font-black text-dark/70 uppercase tracking-widest text-xs">
                              Attach{" "}
                              {activeTool === "assignment"
                                ? "assignment"
                                : "lesson"}{" "}
                              resources (Multi-File PDF / Word)
                            </p>
                            <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-yellow border-[2px] border-dark shadow-[1px_1px_0px_#060E1C]">
                              Upload Multiple
                            </span>
                          </div>
                          <p className="text-xs text-dark/60 font-semibold mb-3">
                            Select one or more tutorial PDFs or converted docx files at a stretch:
                          </p>
                          <input
                            type="file"
                            multiple
                            accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                            onChange={(event) => {
                              const files = Array.from(event.target.files || []);
                              if (files.length > 0) {
                                setFormResourceFiles((prev) => [...prev, ...files]);
                                setFormResourceFile(files[0] || null);
                                setFormResourceName(files.map((f) => f.name).join(", "));
                              }
                            }}
                            className="block w-full text-xs font-bold text-dark file:mr-4 file:rounded-lg file:border-[2px] file:border-dark file:bg-yellow file:px-4 file:py-2 file:text-dark file:font-black file:shadow-[2px_2px_0px_#060E1C] cursor-pointer"
                          />
                          {formResourceFiles.length > 0 ? (
                            <div className="mt-3 space-y-1.5">
                              <p className="text-[11px] font-black uppercase tracking-wider text-dark/70">
                                {formResourceFiles.length} file(s) ready to upload:
                              </p>
                              <div className="flex flex-wrap gap-2">
                                {formResourceFiles.map((file, idx) => (
                                  <div
                                    key={idx}
                                    className="flex items-center gap-2 text-xs font-bold bg-emerald-50 border-[2px] border-emerald-400 rounded-lg px-2.5 py-1 text-emerald-900"
                                  >
                                    <span className="truncate max-w-[180px]">{file.name}</span>
                                    <span className="text-[10px] text-emerald-700">
                                      ({(file.size / 1024).toFixed(0)} KB)
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const updated = formResourceFiles.filter((_, i) => i !== idx);
                                        setFormResourceFiles(updated);
                                        setFormResourceFile(updated[0] || null);
                                        setFormResourceName(updated.map((f) => f.name).join(", "));
                                      }}
                                      className="text-rose-600 hover:text-rose-800 font-black ml-1 text-sm leading-none"
                                      title="Remove file"
                                    >
                                      &times;
                                    </button>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ) : null}
                        </div>

                        <div className="pt-4 border-t-[3px] border-dark/10">
                          <Button
                            className="bg-yellow border-[3px] border-dark text-dark font-black rounded-xl shadow-[4px_4px_0px_#060E1C] transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none active:scale-95 px-8 py-4 h-auto text-sm w-full sm:w-auto"
                            disabled={isSavingAssignment || isLoading}
                            onClick={async () => {
                              const safeTitle = formTitle.trim();

                              if (
                                !safeTitle ||
                                !formSubject ||
                                !formGradeCode
                              ) {
                                setFeedback(
                                  "Title, subject, and grade are required.",
                                );
                                return;
                              }

                              setIsSavingAssignment(true);

                              try {
                                if (activeTool !== "assignment") {
                                  const formData = new FormData();
                                  const toolType = activeTool === "offline-activity" ? "offline_class_notes" : activeTool;
                                  formData.append("type", toolType);
                                  if (activeTool === "offline-activity") {
                                    formData.append("isOfflineNote", "true");
                                  }
                                  formData.append("title", safeTitle);
                                  formData.append("subjectName", formSubject);
                                  formData.append("gradeCode", formGradeCode);
                                  formData.append("tutorId", userId);
                                  if (formTargetStudentId) {
                                    formData.append("targetStudentId", formTargetStudentId);
                                  }
                                  if (activeTool === "quiz") {
                                    formData.append("timeLimit", formDueAt); // Reused field
                                    formData.append(
                                      "instructions",
                                      formInstructions.trim(),
                                    );
                                  } else {
                                    formData.append(
                                      "description",
                                      formInstructions.trim(),
                                    );
                                  }

                                  const result =
                                    await createQuizOrResource(formData);

                                  if (
                                    result.success &&
                                    result.id &&
                                    formResourceFiles.length > 0
                                  ) {
                                    const supabase = createClient();
                                    let uploadedCount = 0;
                                    for (let i = 0; i < formResourceFiles.length; i++) {
                                      const file = formResourceFiles[i];
                                      setFeedback(
                                        `Publishing: uploading resource ${i + 1} of ${formResourceFiles.length} (${file.name})...`,
                                      );
                                      const safeName = `${Date.now()}-${i}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "-")}`;
                                      const objectPath = `assignments/${result.id}/${safeName}`;

                                      const upload = await supabase.storage
                                        .from("assignment-assets")
                                        .upload(objectPath, file);

                                      if (!upload.error) {
                                        await supabase.rpc(
                                          "attach_assignment_asset",
                                          {
                                            target_assignment_id: result.id,
                                            object_path: objectPath,
                                            bucket_id: "assignment-assets",
                                          },
                                        );
                                        uploadedCount++;
                                      }
                                    }
                                    setFeedback(`Successfully published with ${uploadedCount} attached resource(s)!`);
                                  }

                                  setFormTitle("");
                                  setFormInstructions("");
                                  setFormDueAt("");
                                  setFormTargetStudentId("");
                                  setFormResourceName("");
                                  setFormResourceFile(null);
                                  setFormResourceFiles([]);
                                  setShowAssignmentForm(false);
                                  if (!feedback.includes("failed")) {
                                    setFeedback(
                                      `${activeTool} published successfully.`,
                                    );
                                  }
                                  await loadBuilderData();
                                } else if (editingAssignmentId) {
                                  // Update existing assignment
                                  try {
                                    await updateAssignment(editingAssignmentId, safeTitle, formInstructions.trim());
                                    setFormTitle("");
                                    setFormInstructions("");
                                    setFormDueAt("");
                                    setFormResourceName("");
                                    setFormResourceFile(null);
                                  setFormResourceFiles([]);
                                    setEditingAssignmentId(null);
                                    setShowAssignmentForm(false);
                                    setFeedback(`Assignment "${safeTitle}" updated successfully.`);
                                    await loadBuilderData();
                                  } catch (err: unknown) {
                                    setFeedback((err instanceof Error ? err.message : null) || 'Failed to update assignment.');
                                  }
                                  setIsSavingAssignment(false);
                                  return;
                                } else {
                                  const supabase = createClient();
                                  let created: { assignment_id?: string; class_id?: string | null } | null = null;
                                  try {
                                    const res = await createScopedAssignmentAction({
                                      tutorId: userId,
                                      title: safeTitle,
                                      subjectName: formSubject,
                                      gradeCode: formGradeCode,
                                      instructions: formInstructions.trim() || null,
                                      dueAt: formDueAt || null,
                                      targetStudentId: formTargetStudentId || null,
                                    });
                                    created = { assignment_id: res.assignmentId, class_id: res.classId };
                                  } catch (err: unknown) {
                                    setFeedback((err instanceof Error ? err.message : null) || 'Failed to publish assignment.');
                                    setIsSavingAssignment(false);
                                    return;
                                  }

                                  if (
                                    created?.assignment_id &&
                                    formResourceFiles.length > 0
                                  ) {
                                    for (let i = 0; i < formResourceFiles.length; i++) {
                                      const file = formResourceFiles[i];
                                      const safeName = `${Date.now()}-${i}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "-")}`;
                                      const objectPath = `assignments/${created.assignment_id}/${safeName}`;
                                      const upload = await supabase.storage
                                        .from("assignment-assets")
                                        .upload(objectPath, file, {
                                          cacheControl: "3600",
                                          upsert: false,
                                        });

                                      if (!upload.error) {
                                        await supabase.rpc(
                                          "attach_assignment_asset",
                                          {
                                            target_assignment_id:
                                              created.assignment_id,
                                            object_path: objectPath,
                                            bucket_id: "assignment-assets",
                                          },
                                        );
                                      }
                                    }
                                  }

                                  setFormTitle("");
                                  setFormInstructions("");
                                  setFormDueAt("");
                                  setFormTargetStudentId("");
                                  setFormResourceName("");
                                  setFormResourceFile(null);
                                  setFormResourceFiles([]);
                                  setShowAssignmentForm(false);
                                  setFeedback(
                                    created
                                      ? "Assignment published and delivered to targeted student/parent accounts."
                                      : "Assignment published successfully.",
                                  );
                                  await loadBuilderData();
                                }
                              } catch (err: unknown) {
                                setFeedback(
                                  (err instanceof Error ? err.message : null) ||
                                    "An error occurred during publishing.",
                                );
                              } finally {
                                setIsSavingAssignment(false);
                              }
                            }}
                          >
                            {isSavingAssignment
                              ? "Publishing..."
                              : activeTool === "offline-activity"
                                ? "Upload to Pupil's Off-Class Activities"
                                : `Publish ${activeTool === "assignment" ? "Assignment" : activeTool === "quiz" ? "Quiz" : activeTool === "resources" ? "Resource" : "Challenge"}`}
                          </Button>
                        </div>
                      </div>
                    </div>
                  ) : null}

                  {isLoading ? (
                    <div className="rounded-2xl border-[3px] border-dashed border-dark/20 bg-slate-50 p-6 text-center text-sm font-semibold text-dark/60">
                      Loading live workspace data...
                    </div>
                  ) : activeTool === "assignment" || activeTool === "spelling-bee" ? (
                    (activeTool === "assignment"
                      ? standardAssignments
                      : spellingBeeAssignments).length > 0 ? (
                      <div className="grid gap-4">
                        {(activeTool === "assignment"
                          ? standardAssignments
                          : spellingBeeAssignments).map((item) => (
                          <div
                            key={item.id}
                            className="rounded-2xl border-[3px] border-dark bg-off-white p-5 shadow-[4px_4px_0px_#060E1C]"
                          >
                            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-4 gap-3 sm:gap-0 min-w-0">
                              <p className="text-lg sm:text-xl font-black text-dark tracking-tight break-words min-w-0 w-full sm:w-auto">
                                {item.title}
                              </p>
                              <div className="flex gap-2 w-full sm:w-auto shrink-0">
                                <Button
                                  className="h-10 w-10 p-0 rounded-xl border-[2px] border-dark bg-white hover:bg-yellow text-dark shadow-[2px_2px_0px_#060E1C] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none"
                                  onClick={() => {
                                    setFormTitle(item.title);
                                    setFormInstructions(item.instructions || '');
                                    setEditingAssignmentId(item.id);
                                    setShowAssignmentForm(true);
                                    setFeedback(
                                      `Editing "${item.title}". Update the fields and click Publish to save changes.`,
                                    );
                                  }}
                                >
                                  <Edit3 className="h-4 w-4" />
                                </Button>
                                <Button
                                  className="h-10 w-10 p-0 rounded-xl border-[2px] border-dark bg-white hover:bg-rose-500 hover:text-white text-rose-500 shadow-[2px_2px_0px_#060E1C] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none transition-colors"
                                  onClick={async () => {
                                    if (
                                      confirm(
                                        "Are you sure you want to delete this assignment?",
                                      )
                                    ) {
                                      try {
                                        await deleteAssignment(item.id);
                                        setFeedback("Assignment deleted.");
                                        await loadBuilderData();
                                      } catch (err: unknown) {
                                        setFeedback(
                                          err instanceof Error
                                            ? err.message
                                            : "Unable to delete assignment.",
                                        );
                                      }
                                    }
                                  }}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
                              <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-dark bg-white px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg border-[2px] border-dark break-words">
                                {item.className}
                              </span>
                              <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-dark/70 border-[2px] border-dark/20 px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg break-words">
                                Due: {item.due}
                              </span>
                              <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-emerald-800 bg-emerald-100 border-[2px] border-emerald-300 px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg sm:ml-auto break-words">
                                {item.status}
                              </span>
                            </div>

                            <div className="mt-3 pt-3 border-t border-dark/10 flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveTool("quiz");
                                  setEditingAssignmentId(null);
                                  setShowAssignmentForm(true);
                                  setFormTitle(`3-Question Warmup: ${item.title}`);
                                  setFormInstructions(
                                    `Quick 3-question check based on "${item.title}":\n1. State the core rule or definition clearly.\n2. Work through 1 concrete example step by step.\n3. Check and explain one common trap.`
                                  );
                                  setFeedback(`Ready to publish 3-Question Warmup for "${item.title}". Choose class/subject above if needed and click Publish Quiz!`);
                                  window.scrollTo({ top: 0, behavior: "smooth" });
                                }}
                                className="inline-flex items-center gap-1.5 rounded-xl border-[2px] border-dark bg-yellow hover:bg-yellow/90 px-3 py-1.5 text-[11px] font-black text-dark shadow-[2px_2px_0px_#060E1C] cursor-pointer"
                              >
                                ⚡ Send Quick 3-Question Warmup
                              </button>
                              <Link
                                href="/dash/tutor/correction-pod"
                                className="inline-flex items-center gap-1.5 rounded-xl border-[2px] border-dark bg-[#0A1628] hover:bg-navy px-3 py-1.5 text-[11px] font-black text-yellow shadow-[2px_2px_0px_#060E1C]"
                              >
                                Open Correction Pod →
                              </Link>
                            </div>

                            {item.resources.length > 0 ? (
                                <div className="mt-4 space-y-2 rounded-xl border-[2px] border-dark/20 bg-white p-3 min-w-0">
                                  <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-dark/50 break-words">
                                    Attached resources
                                  </p>
                                  {item.resources.map((resource) => (
                                    <div
                                      key={resource.id}
                                      className="text-[10px] sm:text-xs font-bold text-dark break-words"
                                    >
                                    {resource.fileName}
                                  </div>
                                ))}
                              </div>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="rounded-2xl border-[3px] border-dashed border-dark/20 bg-slate-50 p-8 text-center text-sm font-semibold text-dark/60">
                        {activeTool === "assignment"
                          ? "No live assignments yet. Publish one above and it will appear here, in the grading queue, and on matching student dashboards."
                          : "No spelling bee challenges yet. Create one above and it will show up in this workspace."}
                      </div>
                    )
                  ) : activeTool === "quiz" ? (
                    quizzes.length > 0 ? (
                      <div className="grid gap-4">
                        {quizzes.map((item) => (
                          <div
                            key={item.id}
                            className="rounded-2xl border-[3px] border-dark bg-blue-50 p-5 shadow-[4px_4px_0px_#060E1C]"
                          >
                            <div className="flex flex-col sm:flex-row flex-wrap items-start justify-between gap-3 min-w-0">
                              <div className="space-y-2 min-w-0">
                                <p className="text-lg sm:text-xl font-black tracking-tight text-dark break-words">
                                  {item.title}
                                </p>
                                <p className="text-xs sm:text-sm font-bold leading-relaxed text-dark/70 break-words">
                                  {item.instructions}
                                </p>
                              </div>
                              <div className="flex gap-2 shrink-0 w-full sm:w-auto">
                                <span className="rounded-lg border-[2px] border-blue-300 bg-blue-100 px-2 sm:px-3 py-1 sm:py-1.5 text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-blue-900 h-fit break-words">
                                  {item.status}
                                </span>
                                <Button
                                  className="h-10 w-10 p-0 rounded-xl border-[2px] border-dark bg-white hover:bg-rose-500 hover:text-white text-rose-500 shadow-[2px_2px_0px_#060E1C] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none transition-colors"
                                  onClick={async () => {
                                    if (
                                      confirm(
                                        "Are you sure you want to delete this quiz?",
                                      )
                                    ) {
                                      try {
                                        await deleteQuiz(item.id);
                                        setFeedback("Quiz deleted.");
                                        await loadBuilderData();
                                      } catch (err: unknown) {
                                        setFeedback(
                                          err instanceof Error
                                            ? err.message
                                            : "Unable to delete quiz.",
                                        );
                                      }
                                    }
                                  }}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                            <div className="mt-4 flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
                              <span className="rounded-lg border-[2px] border-dark bg-white px-2 sm:px-3 py-1 sm:py-1.5 text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-dark break-words">
                                {item.className}
                              </span>
                              <span className="rounded-lg border-[2px] border-dark/20 px-2 sm:px-3 py-1 sm:py-1.5 text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-dark/70 break-words">
                                {item.timeLimitLabel}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="rounded-2xl border-[3px] border-dashed border-dark/20 bg-slate-50 p-8 text-center text-sm font-semibold text-dark/60">
                        No quizzes or challenges have been published yet. Create
                        one above and it will appear here only.
                      </div>
                    )
                  ) : activeTool === "resources" || activeTool === "offline-activity" ? (
                    resources.length > 0 ? (
                      <div className="grid gap-4">
                        {resources.map((item) => (
                          <div
                            key={item.id}
                            className={`rounded-2xl border-[3px] border-dark p-5 shadow-[4px_4px_0px_#060E1C] ${activeTool === "offline-activity" ? "bg-emerald-50" : "bg-amber-50"}`}
                          >
                            <div className="flex flex-col sm:flex-row items-start justify-between gap-3 min-w-0">
                              <div className="space-y-2 min-w-0">
                                <p className="text-lg sm:text-xl font-black tracking-tight text-dark break-words">
                                  {item.title}
                                </p>
                                <p className="text-xs sm:text-sm font-bold leading-relaxed text-dark/70 break-words">
                                  {item.description}
                                </p>
                              </div>
                              <Button
                                className="h-10 w-10 p-0 rounded-xl border-[2px] border-dark bg-white hover:bg-rose-500 hover:text-white text-rose-500 shadow-[2px_2px_0px_#060E1C] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none transition-colors shrink-0"
                                onClick={async () => {
                                  if (
                                    confirm(
                                      "Are you sure you want to delete this resource?",
                                    )
                                  ) {
                                    try {
                                      await deleteResource(item.id);
                                      setFeedback("Resource deleted.");
                                      await loadBuilderData();
                                    } catch (err: unknown) {
                                      setFeedback(
                                        err instanceof Error
                                          ? err.message
                                          : "Unable to delete resource.",
                                      );
                                    }
                                  }
                                }}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                            <div className="mt-4 flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
                              <span className="rounded-lg border-[2px] border-dark bg-white px-2 sm:px-3 py-1 sm:py-1.5 text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-dark break-words">
                                {item.className}
                              </span>
                              <span className="rounded-lg border-[2px] border-dark/20 px-2 sm:px-3 py-1 sm:py-1.5 text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-dark/70 break-words">
                                Added {item.createdLabel}
                              </span>
                            </div>
                            {item.files && item.files.length > 0 && (
                              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 mt-4">
                                {item.files.map((file) => {
                                  const lower = file.fileName.toLowerCase();
                                  const isViewable = lower.endsWith('.pdf') || lower.endsWith('.docx') || lower.endsWith('.doc') || lower.endsWith('.png') || lower.endsWith('.jpg') || lower.endsWith('.jpeg');
                                  const displayName = cleanFileName(file.fileName);
                                  return (
                                    <div 
                                      key={file.id} 
                                      className="flex flex-col gap-2 rounded-xl border-[2px] border-dark bg-white p-3 shadow-[2px_2px_0px_#060E1C]"
                                    >
                                      <span className="truncate text-xs font-black text-dark" title={displayName}>{displayName}</span>
                                      <div className="flex items-center gap-2 mt-1">
                                        {isViewable && file.downloadUrl && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setActivePdfUrl(file.downloadUrl);
                                              setActivePdfTitle(displayName);
                                            }}
                                            className="flex-1 flex items-center justify-center gap-1 rounded-lg border-[2px] border-dark bg-yellow px-2 py-1 text-[10px] font-black uppercase tracking-wider text-dark hover:translate-y-[-1px] transition-all"
                                          >
                                            <Eye className="h-3 w-3" />
                                            View
                                          </button>
                                        )}
                                        {file.downloadUrl && (
                                          <a 
                                            href={file.downloadUrl}
                                            download={displayName}
                                            className="flex-1 flex items-center justify-center gap-1 rounded-lg border-[2px] border-dark bg-slate-100 px-2 py-1 text-[10px] font-black uppercase tracking-wider text-dark hover:translate-y-[-1px] transition-all"
                                          >
                                            <Download className="h-3 w-3" />
                                            Get
                                          </a>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="rounded-2xl border-[3px] border-dashed border-dark/20 bg-slate-50 p-8 text-center text-sm font-semibold text-dark/60">
                        {activeTool === "offline-activity"
                          ? "No offline 1-on-1 class notes uploaded yet. Upload recap notes or worked solution PDFs above and they will appear directly in the pupil's Off-Class Activities."
                          : "No lesson resources have been shared yet. Upload one above and it will appear here only."}
                      </div>
                    )
                  ) : null}

                  {activeTool === "comprehension" && (
                    <ComprehensionLibrary
                      tutorId={userId}
                      initialGradeCode={formGradeCode}
                      gradeLevels={gradeLevels}
                    />
                  )}

                  {activeTool === "ai-generator" && (
                    <div className="space-y-6 min-w-0">
                      <div className="rounded-[20px] sm:rounded-2xl border-[3px] border-dark bg-yellow/5 p-5 sm:p-8 shadow-[4px_4px_0px_#060E1C] sm:shadow-[5px_5px_0px_#060E1C] space-y-6 min-w-0">
                        <div className="flex items-center gap-3 min-w-0">
                          <Sparkles className="w-6 h-6 sm:w-8 sm:h-8 text-yellow-600 shrink-0" />
                          <h3 className="text-xl sm:text-2xl font-black text-dark break-words">
                            Quick AI Generator
                          </h3>
                        </div>
                        <div className="grid gap-4 sm:gap-6 md:grid-cols-2 min-w-0">
                          <div className="space-y-4">
                            <div>
                              <label className="text-xs font-black uppercase tracking-widest text-dark/60">
                                I want to create a...
                              </label>
                              <select
                                value={aiType}
                                onChange={(e) => setAiType(e.target.value)}
                                className="w-full mt-2 rounded-xl border-[3px] border-dark bg-white px-4 py-3 text-sm font-bold text-dark outline-none focus:border-yellow"
                              >
                                <option value="lesson_note">Lesson Note</option>
                                <option value="story">Story</option>
                                <option value="comprehension">
                                  Comprehension
                                </option>
                                <option value="quiz">Quiz</option>
                                <option value="worksheet">Worksheet</option>
                                <option value="spelling_bee">
                                  Spelling Bee
                                </option>
                              </select>
                            </div>
                            <div>
                              <label className="text-xs font-black uppercase tracking-widest text-dark/60">
                                About this topic...
                              </label>
                              <input
                                value={aiTopic}
                                onChange={(e) => setAiTopic(e.target.value)}
                                placeholder="e.g. Photosynthesis"
                                className="w-full mt-2 rounded-xl border-[3px] border-dark bg-white px-4 py-3 text-sm font-bold text-dark outline-none focus:border-yellow"
                              />
                            </div>
                            <Button
                              className="w-full bg-yellow border-[3px] border-dark text-dark font-black rounded-xl shadow-[4px_4px_0px_#060E1C] h-auto py-4"
                              disabled={
                                isGeneratingAi ||
                                !aiTopic ||
                                !formSubject ||
                                !formGradeCode
                              }
                              onClick={() => void runAiGeneration()}
                            >
                              {isGeneratingAi
                                ? "Thinking..."
                                : "Generate with Edvoura AI"}
                            </Button>
                            {feedback ? (
                              <div
                                className={`rounded-xl border-[3px] p-3 text-xs font-black shadow-[3px_3px_0px_#060E1C] ${
                                  aiFeedbackTone === "success"
                                    ? "border-emerald-400 bg-emerald-100 text-emerald-900"
                                    : aiFeedbackTone === "error"
                                      ? "border-rose-400 bg-rose-100 text-rose-900"
                                      : "border-dark bg-blue-100 text-dark"
                                }`}
                              >
                                {feedback}
                              </div>
                            ) : null}
                          </div>
                          <div className="rounded-[20px] sm:rounded-2xl border-[3px] border-dark bg-white p-5 sm:p-6 shadow-[4px_4px_0px_#060E1C] min-h-[250px] sm:min-h-[300px] min-w-0 flex flex-col">
                            <div className="flex items-center justify-between mb-4 border-b-2 border-dark pb-2 min-w-0">
                              <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-dark/50 break-words">
                                AI Output Preview
                              </p>
                              {aiResult !== null && (
                                <button
                                  onClick={() => {
                                    setAiResult(null);
                                    setAiContentId(null);
                                    setFeedback("");
                                  }}
                                  className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-rose-500 hover:text-rose-600 transition-colors shrink-0"
                                >
                                  Clear Result
                                </button>
                              )}
                            </div>
                            {aiResult !== null ? (
                              <div className="overflow-auto max-h-[500px]">
                                <AIContentPreview content={aiResult} />
                              </div>
                            ) : (
                              <div className="flex flex-col items-center justify-center h-full text-center space-y-3">
                                <Sparkles className="w-12 h-12 text-dark/10" />
                                <p className="text-xs font-bold text-dark/40">
                                  Results will appear here after generation.
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="rounded-[20px] sm:rounded-2xl border-[3px] border-dark bg-white p-5 sm:p-8 shadow-[4px_4px_0px_#060E1C] sm:shadow-[5px_5px_0px_#060E1C] space-y-6 min-w-0">
                        <div className="flex flex-col gap-4 border-b-[3px] border-dark pb-5 md:flex-row md:items-center md:justify-between min-w-0">
                          <div className="space-y-2 min-w-0">
                            <h3 className="text-2xl sm:text-3xl font-black tracking-tight text-dark break-words">
                              Edvoura AI Content Assistant
                            </h3>
                            <p className="text-xs sm:text-sm font-bold text-dark/70 break-words">
                              Expanded workspace for lesson notes, stories,
                              quizzes, spelling bees, and publish-ready
                              classroom content.
                            </p>
                          </div>
                          <div className="inline-flex h-fit items-center gap-2 rounded-xl border-[2px] sm:border-[3px] border-dark bg-yellow px-3 sm:px-4 py-1.5 sm:py-2 text-[9px] sm:text-[10px] font-black uppercase tracking-[0.1em] sm:tracking-[0.16em] shadow-[2px_2px_0px_#060E1C] sm:shadow-[3px_3px_0px_#060E1C] w-fit">
                            <Sparkles className="h-4 w-4" />
                            Tutor-Controlled AI
                          </div>
                        </div>
                        <div className="grid gap-4 md:grid-cols-2">
                          <div className="rounded-xl border-[3px] border-dark bg-emerald-100 p-4 shadow-[3px_3px_0px_#060E1C]">
                            <p className="text-[10px] font-black uppercase tracking-[0.16em] text-dark/70">
                              Generation Status
                            </p>
                            <p className="mt-2 text-sm font-bold text-dark">
                              {isGeneratingAi
                                ? "Generation in progress..."
                                : aiResult
                                  ? "Draft generated and ready for review."
                                  : "Awaiting prompt."}
                            </p>
                          </div>
                          <div className="rounded-xl border-[3px] border-dark bg-blue-100 p-4 shadow-[3px_3px_0px_#060E1C]">
                            <p className="text-[10px] font-black uppercase tracking-[0.16em] text-dark/70">
                              Publish Readiness
                            </p>
                            <p className="mt-2 text-sm font-bold text-dark">
                              {aiContentId
                                ? "Draft saved in database. One click to publish."
                                : "Generate content to enable publish."}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-6 min-w-0">
              <div className="border-[3px] sm:border-[4px] border-dark rounded-[20px] sm:rounded-3xl bg-yellow/10 p-5 sm:p-8 shadow-[4px_4px_0px_#060E1C] sm:shadow-[8px_8px_0px_#060E1C] space-y-6 sm:space-y-8 min-w-0">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="p-2 sm:p-3 bg-yellow border-[2px] sm:border-[3px] border-dark rounded-xl sm:rounded-2xl shadow-[2px_2px_0px_#060E1C] sm:shadow-[3px_3px_0px_#060E1C] shrink-0">
                    <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 text-dark" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-2xl sm:text-3xl font-black text-dark tracking-tight leading-none break-words">
                      Edvoura AI
                    </h3>
                    <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-dark/60 mt-1 break-words">
                      Content Assistant
                    </p>
                  </div>
                </div>

                <p className="max-w-4xl text-xs sm:text-sm font-bold text-dark/70 leading-relaxed break-words">
                  Automate your curriculum with Edvoura AI. Generate lesson
                  notes, quizzes, spelling bees, and tutor-ready study content
                  in seconds.
                </p>

                <div className="grid gap-6 xl:grid-cols-3 min-w-0">
                  <div className="space-y-4 xl:col-span-2 min-w-0">
                    <div className="grid gap-4 md:grid-cols-2 min-w-0">
                      <div className="space-y-2 min-w-0">
                        <label className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-dark/60 break-words">
                          Content Type
                        </label>
                        <select
                          value={aiType}
                          onChange={(e) => setAiType(e.target.value)}
                          className="w-full rounded-xl border-[2px] sm:border-[3px] border-dark bg-white px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm font-bold text-dark outline-none focus:border-yellow shadow-[2px_2px_0px_#060E1C] sm:shadow-[3px_3px_0px_#060E1C]"
                        >
                          <option value="lesson_note">Lesson Note</option>
                          <option value="story">Story</option>
                          <option value="comprehension">Comprehension</option>
                          <option value="quiz">Quiz</option>
                          <option value="worksheet">Worksheet</option>
                          <option value="spelling_bee">Spelling Bee</option>
                        </select>
                      </div>

                      <div className="space-y-2 min-w-0">
                        <label className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-dark/60 break-words">
                          Topic
                        </label>
                        <input
                          value={aiTopic}
                          onChange={(e) => setAiTopic(e.target.value)}
                          placeholder="e.g. Algebra Basics"
                          className="w-full rounded-xl border-[2px] sm:border-[3px] border-dark bg-white px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm font-bold text-dark outline-none focus:border-yellow shadow-[2px_2px_0px_#060E1C] sm:shadow-[3px_3px_0px_#060E1C]"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-dark/60">
                        Subject & Grade
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={formSubject}
                          onChange={(event) =>
                            setFormSubject(event.target.value)
                          }
                          className="w-full rounded-xl border-[3px] border-dark bg-white px-3 py-3 text-xs font-bold text-dark outline-none focus:border-yellow shadow-[2px_2px_0px_#060E1C]"
                        >
                          <option value="">Subject</option>
                          {subjects.map((s) => (
                            <option key={s.id} value={s.name}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                        <select
                          value={formGradeCode}
                          onChange={(event) =>
                            setFormGradeCode(event.target.value)
                          }
                          className="w-full rounded-xl border-[3px] border-dark bg-white px-3 py-3 text-xs font-bold text-dark outline-none focus:border-yellow shadow-[2px_2px_0px_#060E1C]"
                        >
                          <option value="">Grade</option>
                          {gradeLevels.map((g) => (
                            <option key={g.id} value={g.code}>
                              {g.display_name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4 min-w-0">
                    <Button
                      disabled={
                        isGeneratingAi ||
                        !aiTopic ||
                        !formSubject ||
                        !formGradeCode
                      }
                      onClick={() => void runAiGeneration()}
                      className="bg-yellow border-[2px] sm:border-[3px] border-dark text-dark font-black px-4 sm:px-6 py-3 sm:py-4 w-full text-xs sm:text-sm shadow-[3px_3px_0px_#060E1C] sm:shadow-[4px_4px_0px_#060E1C] hover:translate-y-[2px] hover:translate-x-[2px] hover:shadow-none transition-all disabled:opacity-50 break-words"
                    >
                      {isGeneratingAi ? "Thinking..." : "Generate Now"}
                    </Button>
                    <Button
                      disabled={isPublishingAi || !aiContentId}
                      onClick={() => void publishAiContent()}
                      className="w-full bg-emerald-400 border-[2px] sm:border-[3px] border-dark text-dark font-black px-4 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm shadow-[3px_3px_0px_#060E1C] sm:shadow-[4px_4px_0px_#060E1C] hover:translate-y-[2px] hover:translate-x-[2px] hover:shadow-none transition-all disabled:opacity-50 break-words"
                    >
                      {isPublishingAi
                        ? "Publishing..."
                        : "Publish to Student Hubs"}
                    </Button>
                    {feedback ? (
                      <div
                        className={`rounded-xl border-[3px] p-3 text-xs font-black shadow-[3px_3px_0px_#060E1C] ${
                          aiFeedbackTone === "success"
                            ? "border-emerald-400 bg-emerald-100 text-emerald-900"
                            : aiFeedbackTone === "error"
                              ? "border-rose-400 bg-rose-100 text-rose-900"
                              : "border-dark bg-blue-100 text-dark"
                        }`}
                      >
                        {feedback}
                      </div>
                    ) : null}
                  </div>
                </div>

                {Boolean(aiResult) ? (
                  <div className="rounded-[20px] sm:rounded-2xl border-[3px] border-dark bg-white p-4 sm:p-5 shadow-[4px_4px_0px_#060E1C] min-w-0">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-2 border-b-[2px] border-dark pb-2 gap-2 sm:gap-0 min-w-0">
                      <div className="flex items-center gap-3 min-w-0 w-full sm:w-auto">
                        <h4 className="font-black text-xs sm:text-sm uppercase tracking-widest break-words">
                          Result Preview
                        </h4>
                        <button
                          onClick={() => {
                            setAiResult(null);
                            setAiContentId(null);
                            setFeedback("");
                          }}
                          className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-rose-500 hover:text-rose-600 transition-colors ml-auto sm:ml-4 h-fit shrink-0"
                        >
                          Discard Draft
                        </button>
                      </div>
                      <span className="text-[9px] sm:text-[10px] font-bold text-dark/40 break-words">
                        ID: {aiContentId?.split("-")[0]}...
                      </span>
                    </div>
                    <div className="overflow-auto max-h-[500px] p-2 bg-gray-50 border-[2px] border-dark rounded-xl">
                      <AIContentPreview content={aiResult} />
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="border-[3px] border-dark rounded-[20px] sm:rounded-3xl bg-blue-100 p-5 sm:p-6 shadow-[4px_4px_0px_#060E1C] sm:shadow-[5px_5px_0px_#060E1C] min-w-0">
                <h3 className="text-lg sm:text-xl font-black text-dark mb-4 break-words">
                  What This Connects
                </h3>
                <div className="space-y-3 text-sm font-semibold text-dark/80">
                  <p>
                    Tutor assignment publish{" "}
                    <ArrowRight className="inline h-3 w-3 mx-1" /> class
                    creation <ArrowRight className="inline h-3 w-3 mx-1" />{" "}
                    student enrollment{" "}
                    <ArrowRight className="inline h-3 w-3 mx-1" /> student
                    assignment feed{" "}
                    <ArrowRight className="inline h-3 w-3 mx-1" /> tutor grading
                    queue.
                  </p>
                  <p className="p-3 bg-white border-[2px] border-dark rounded-xl shadow-[2px_2px_0px_#060E1C]">
                    Quizzes, reading resources, worksheets, and live Google Meet links publish directly to targeted student dashboards.
                  </p>
                </div>
              </div>

              <div className="border-[3px] border-dark rounded-[20px] sm:rounded-3xl bg-white p-5 sm:p-6 shadow-[4px_4px_0px_#060E1C] sm:shadow-[5px_5px_0px_#060E1C] min-w-0">
                <h3 className="text-lg sm:text-xl font-black text-dark mb-4 break-words">
                  Related Pages
                </h3>
                <div className="space-y-3">
                  <Link
                    href="/dash/tutor/roster"
                    className="flex items-center justify-between rounded-xl border-[2px] border-dark bg-off-white px-4 py-3 text-sm font-black text-dark hover:bg-yellow hover:translate-x-[2px] hover:translate-y-[2px] shadow-[3px_3px_0px_#060E1C] hover:shadow-none transition-all"
                  >
                    View enrolled students <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/dash/tutor/grading"
                    className="flex items-center justify-between rounded-xl border-[2px] border-dark bg-off-white px-4 py-3 text-sm font-black text-dark hover:bg-yellow hover:translate-x-[2px] hover:translate-y-[2px] shadow-[3px_3px_0px_#060E1C] hover:shadow-none transition-all"
                  >
                    Open grading queue <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/dash/tutor/schedule"
                    className="flex items-center justify-between gap-2 rounded-xl border-[2px] border-dark bg-off-white px-4 py-3 text-sm font-black text-dark hover:bg-yellow hover:translate-x-[2px] hover:translate-y-[2px] shadow-[3px_3px_0px_#060E1C] hover:shadow-none transition-all min-w-0"
                  >
                    <span className="truncate">Open live schedule</span> <ArrowRight className="h-4 w-4 shrink-0" />
                  </Link>
                </div>
              </div>
            </div>
          </section>
        </div>
      </section>
      <PDFViewerModal
        isOpen={activePdfUrl !== null}
        onClose={() => {
          setActivePdfUrl(null);
          setActivePdfTitle("");
        }}
        pdfUrl={activePdfUrl}
        title={activePdfTitle}
        unlockedWeek={36}
      />
    </div>
  );
}

function ToolCard({
  title,
  subtitle,
  icon: Icon,
  active,
  onClick,
}: {
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-[20px] sm:rounded-2xl border-[2px] sm:border-[3px] p-4 sm:p-5 text-left transition-all min-w-0 w-full ${
        active
          ? "border-dark bg-yellow shadow-[4px_4px_0px_#060E1C] sm:shadow-[5px_5px_0px_#060E1C] translate-x-[-2px] translate-y-[-2px]"
          : "border-dark bg-white shadow-[2px_2px_0px_#060E1C] sm:shadow-[3px_3px_0px_#060E1C] hover:bg-off-white hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[3px_3px_0px_#060E1C] sm:hover:shadow-[4px_4px_0px_#060E1C]"
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-0 min-w-0">
        <p className="text-base sm:text-lg font-black text-dark tracking-tight leading-tight pr-0 sm:pr-2 break-words">
          {title}
        </p>
        <Icon
          className={`h-5 w-5 sm:h-6 sm:w-6 shrink-0 ${active ? "text-dark" : "text-dark/50"}`}
        />
      </div>
      <p className="mt-2 text-[10px] sm:text-xs font-bold text-dark/70 break-words">{subtitle}</p>
      <div
        className={`mt-4 inline-flex px-2 py-1 text-[10px] font-black uppercase tracking-widest border-[2px] border-dark rounded-md ${active ? "bg-white text-dark" : "bg-transparent text-dark/40 border-dark/20"}`}
      >
        {active ? "Selected" : "Open"}
      </div>
    </button>
  );
}

function Stat({
  title,
  value,
  bgColor = "bg-white",
}: {
  title: string;
  value: string;
  bgColor?: string;
}) {
  return (
    <div
      className={`border-[2px] sm:border-[3px] border-dark rounded-[20px] sm:rounded-2xl ${bgColor} p-4 sm:p-5 shadow-[3px_3px_0px_#060E1C] sm:shadow-[4px_4px_0px_#060E1C] min-w-0`}
    >
      <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.1em] sm:tracking-widest text-dark/70 break-words">
        {title}
      </p>
      <p className="mt-1 sm:mt-2 text-2xl sm:text-3xl font-black text-dark tracking-tight break-words">
        {value}
      </p>
    </div>
  );
}
