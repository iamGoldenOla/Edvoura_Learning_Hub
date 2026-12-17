'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import * as THREE from 'three';
import {
  ArrowLeft,
  BookMarked,
  BookOpen,
  Calculator,
  CheckCircle2,
  ClipboardList,
  Cog,
  FileText,
  Hand,
  HelpCircle,
  MessageCircle,
  Minus,
  Plus,
  Send,
  Sparkles,
  Upload,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import { EDVOURA_AVATARS, TUTOR_EDINA_AVATAR, getDefaultAvatar } from '@/lib/avatars';
import { speakGuidanceText } from '@/lib/voice/speak';
import type { CorrectionStep } from '@/app/api/pods/corrections/route';

type EnrolledStudent = {
  userId: string;
  fullName: string;
  skillPoints: number;
  shirtColor: string;
  hairColor: string;
  portraitSrc: string;
};

type CorrectionSession = {
  id: string;
  tutor_user_id: string;
  grade_level_code: string;
  assignment_id: string | null;
  title: string;
  subject_name: string;
  problem_prompt: string;
  common_mistake: string | null;
  model_solution: string;
  steps_json: CorrectionStep[];
  current_step_index: number;
  is_active: boolean;
  updated_at: string;
};

type CorrectionAck = {
  id: string;
  session_id: string;
  student_user_id: string;
  status: 'reviewing' | 'needs_help' | 'corrected';
  student_note: string | null;
  awarded_sp: number;
};

type AssignmentOption = {
  id: string;
  title: string;
  instructions: string | null;
  subjectName: string;
};

export interface AssignmentCorrectionPodStudioProps {
  role: 'student' | 'tutor';
  viewerUserId: string;
  viewerName: string;
  viewerAvatarSrc?: string | null;
  initialGradeCode: string;
  initialSkillPoints?: number;
  backHref: string;
}

const DESK_COORDS: Array<{ x: number; y: number; z: number }> = [
  // Tier 1 (Front floor deck)
  { x: -3.9, y: 0.0, z: 2.35 },
  { x: 0.0, y: 0.0, z: 2.55 },
  { x: 3.9, y: 0.0, z: 2.35 },
  // Tier 2 (Middle cobalt riser deck)
  { x: -4.2, y: 0.38, z: 0.65 },
  { x: -1.4, y: 0.38, z: 0.65 },
  { x: 1.4, y: 0.38, z: 0.65 },
  { x: 4.2, y: 0.38, z: 0.65 },
  // Tier 3 (Back top riser deck)
  { x: -4.8, y: 0.76, z: -1.15 },
  { x: -2.4, y: 0.76, z: -1.15 },
  { x: 0.0, y: 0.76, z: -1.15 },
  { x: 2.4, y: 0.76, z: -1.15 },
  { x: 4.8, y: 0.76, z: -1.15 },
];

function createBrightSkyWindowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 360;
  const ctx = canvas.getContext('2d')!;

  const sky = ctx.createLinearGradient(0, 0, 0, 360);
  sky.addColorStop(0, '#93C5FD');
  sky.addColorStop(0.6, '#DBEAFE');
  sky.addColorStop(1, '#EFF6FF');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 360);

  // Soft daylight clouds
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  for (const [cx, cy, r] of [
    [110, 88, 34],
    [142, 82, 40],
    [176, 92, 30],
    [350, 74, 28],
    [382, 70, 36],
    [412, 80, 26],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp light-slate/blue city skyline silhouette
  const buildings = [
    [10, 175, 58, 185],
    [76, 140, 52, 220],
    [136, 195, 48, 165],
    [192, 122, 62, 238],
    [262, 165, 56, 195],
    [326, 130, 58, 230],
    [392, 180, 52, 180],
    [452, 145, 54, 215],
  ];
  for (const [bx, by, bw, bh] of buildings) {
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (let ry = by + 12; ry < 340; ry += 20) {
      for (let rx = bx + 8; rx < bx + bw - 10; rx += 14) {
        ctx.fillRect(rx, ry, 7, 10);
      }
    }
  }

  // Architectural window mullions
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 10;
  ctx.strokeRect(4, 4, 504, 352);
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(170, 0);
  ctx.lineTo(170, 360);
  ctx.moveTo(342, 0);
  ctx.lineTo(342, 360);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWallScreenTexture(
  header: string,
  bigMetric: string,
  subText: string,
  accentHex: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 400;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0B1730';
  ctx.fillRect(0, 0, 640, 400);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 624, 384);

  ctx.fillStyle = '#94A3B8';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(header.slice(0, 26), 34, 58);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 72px system-ui, sans-serif';
  ctx.fillText(bigMetric.slice(0, 14), 34, 175);

  ctx.fillStyle = accentHex;
  ctx.font = 'bold 28px system-ui, sans-serif';
  const words = subText.split(/\s+/);
  let line = '';
  let y = 248;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (test.length > 34) {
      ctx.fillText(line, 34, y);
      line = w;
      y += 38;
      if (y > 356) break;
    } else {
      line = test;
    }
  }
  if (line && y <= 356) ctx.fillText(line, 34, y);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSeatBadgeSprite(opts: {
  name: string;
  isSelf?: boolean;
  isTutor?: boolean;
  statusText: string;
  statusColor: string;
  portraitSrc: string;
}): { sprite: THREE.Sprite; tex: THREE.CanvasTexture; mat: THREE.SpriteMaterial } {
  const canvas = document.createElement('canvas');
  canvas.width = 400;
  canvas.height = 176;
  const ctx = canvas.getContext('2d')!;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const draw = (img?: HTMLImageElement) => {
    ctx.clearRect(0, 0, 400, 176);

    // Top circular portrait
    ctx.save();
    ctx.beginPath();
    ctx.arc(200, 48, 38, 0, Math.PI * 2);
    ctx.fillStyle = '#0F172A';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = opts.isSelf ? '#10B981' : opts.isTutor ? '#F5C518' : '#3B82F6';
    ctx.stroke();
    ctx.clip();
    if (img) {
      ctx.drawImage(img, 162, 10, 76, 76);
    } else {
      ctx.fillStyle = opts.isTutor ? '#F5C518' : '#2563EB';
      ctx.fillRect(162, 10, 76, 76);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 30px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(opts.name.slice(0, 1).toUpperCase(), 200, 58);
    }
    ctx.restore();

    // Rounded Status Card Pill below head (like Webbo3 seat pill)
    ctx.fillStyle = opts.isSelf ? '#1D4ED8' : 'rgba(15, 23, 42, 0.92)';
    ctx.beginPath();
    ctx.roundRect(42, 94, 316, 72, 18);
    ctx.fill();
    ctx.strokeStyle = opts.statusColor;
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.font = '900 22px system-ui, sans-serif';
    const label = opts.isSelf ? `${opts.name.slice(0, 14)} · YOU` : opts.name.slice(0, 18);
    ctx.fillText(label, 200, 124);

    ctx.fillStyle = opts.statusColor;
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText(opts.statusText.slice(0, 28), 200, 152);

    tex.needsUpdate = true;
  };

  draw();
  if (typeof Image !== 'undefined' && opts.portraitSrc) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => draw(img);
    img.src = opts.portraitSrc;
  }

  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.78, 0.78, 1);
  return { sprite, tex, mat };
}

function buildNeoBrutalistPerson(opts: {
  hoodieHex: string;
  hairHex: string;
  skinHex?: string;
  isTutor?: boolean;
}) {
  const group = new THREE.Group();
  const edgeMat = new THREE.LineBasicMaterial({ color: '#060E1C' });
  const addPart = (geo: THREE.BufferGeometry, mat: THREE.Material, pos: [number, number, number]) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), edgeMat));
    group.add(mesh);
    return mesh;
  };

  const hoodieMat = new THREE.MeshStandardMaterial({ color: opts.hoodieHex, roughness: 0.55 });
  const skinMat = new THREE.MeshStandardMaterial({ color: opts.skinHex || '#8D5524', roughness: 0.65 });
  const hairMat = new THREE.MeshStandardMaterial({ color: opts.hairHex || '#111827', roughness: 0.75 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.7 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.4 });

  // Hoodie torso + collar
  addPart(new THREE.BoxGeometry(0.5, 0.56, 0.3), hoodieMat, [0, 0.68, 0]);
  addPart(new THREE.BoxGeometry(0.36, 0.08, 0.32), hoodieMat, [0, 0.96, 0]);

  // Neck + Head + Hair
  addPart(new THREE.CylinderGeometry(0.08, 0.09, 0.1, 10), skinMat, [0, 1.01, 0]);
  addPart(new THREE.BoxGeometry(0.32, 0.32, 0.32), skinMat, [0, 1.19, 0]);
  addPart(new THREE.BoxGeometry(0.35, 0.11, 0.35), hairMat, [0, 1.36, -0.01]);

  // Arms
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.32, 0.88, 0);
  const lSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.44, 0.16), hoodieMat);
  lSleeve.position.set(0, -0.18, 0.08);
  lSleeve.rotation.x = opts.isTutor ? -0.35 : -0.95;
  leftArm.add(lSleeve);
  group.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.name = 'rightArm';
  rightArm.position.set(0.32, 0.88, 0);
  const rSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.44, 0.16), hoodieMat);
  rSleeve.position.set(0, -0.18, 0.08);
  rSleeve.rotation.x = opts.isTutor ? -0.35 : -0.95;
  rightArm.add(rSleeve);
  group.add(rightArm);

  if (opts.isTutor) {
    addPart(new THREE.BoxGeometry(0.17, 0.52, 0.18), pantsMat, [-0.12, 0.28, 0]);
    addPart(new THREE.BoxGeometry(0.17, 0.52, 0.18), pantsMat, [0.12, 0.28, 0]);
    addPart(new THREE.BoxGeometry(0.18, 0.1, 0.25), shoeMat, [-0.12, 0.05, 0.04]);
    addPart(new THREE.BoxGeometry(0.18, 0.1, 0.25), shoeMat, [0.12, 0.05, 0.04]);
  } else {
    addPart(new THREE.BoxGeometry(0.16, 0.36, 0.18), pantsMat, [-0.12, 0.28, -0.05]);
    addPart(new THREE.BoxGeometry(0.16, 0.36, 0.18), pantsMat, [0.12, 0.28, -0.05]);
  }

  return group;
}

export function AssignmentCorrectionPodStudio({
  role,
  viewerUserId,
  viewerName,
  viewerAvatarSrc,
  initialGradeCode,
  initialSkillPoints = 0,
  backHref,
}: AssignmentCorrectionPodStudioProps) {
  const supabase = useMemo(() => createClient(), []);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [gradeCode, setGradeCode] = useState(initialGradeCode || 'grade_5');
  const [tableReady, setTableReady] = useState(true);
  const [sessions, setSessions] = useState<CorrectionSession[]>([]);
  const [acks, setAcks] = useState<CorrectionAck[]>([]);
  const [enrolledStudents, setEnrolledStudents] = useState<EnrolledStudent[]>([]);
  const [assignmentOptions, setAssignmentOptions] = useState<AssignmentOption[]>([]);
  const [skillPoints, setSkillPoints] = useState(initialSkillPoints);

  const [viewDim, setViewDim] = useState<'3d' | '2d'>('3d');
  const [cameraAngle, setCameraAngle] = useState<'room' | 'above'>('room');
  const [zoomOffset, setZoomOffset] = useState(0);
  const [orbitYaw, setOrbitYaw] = useState(0);
  const [clockText, setClockText] = useState('--:--');
  const [previewAllSeats, setPreviewAllSeats] = useState(false);

  const [activeDrawer, setActiveDrawer] = useState<
    null | 'brief' | 'steps' | 'submit' | 'chat' | 'tutor_builder' | 'roster'
  >(role === 'tutor' ? 'tutor_builder' : 'steps');

  const [onlineUsers, setOnlineUsers] = useState<Record<string, { fullName: string; handRaised: boolean }>>({});
  const [handRaised, setHandRaised] = useState(false);
  const [chatMessages, setChatMessages] = useState<Array<{ id: string; sender: string; text: string }>>([
    {
      id: 'init-1',
      sender: 'Tutor Edina',
      text: 'Welcome to the 3D Assignment Correction Pod! Let us review mistakes together step by step.',
    },
  ]);
  const [chatInput, setChatInput] = useState('');

  // Tutor creation / launch form
  const [selectedAssignmentId, setSelectedAssignmentId] = useState('');
  const [draftTitle, setDraftTitle] = useState('');
  const [draftSubject, setDraftSubject] = useState('Mathematics');
  const [draftPrompt, setDraftPrompt] = useState('');
  const [draftMistake, setDraftMistake] = useState('');
  const [draftSolution, setDraftSolution] = useState('');
  const [draftSteps, setDraftSteps] = useState<CorrectionStep[]>([]);
  const [isAiDrafting, setIsAiDrafting] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Student retry / correction form
  const [retryNote, setRetryNote] = useState('');
  const [retryFile, setRetryFile] = useState<File | null>(null);
  const [isSubmittingFix, setIsSubmittingFix] = useState(false);
  const [fixResult, setFixResult] = useState<{ score?: number; feedback?: string } | null>(null);

  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const cameraAngleRef = useRef(cameraAngle);
  const zoomOffsetRef = useRef(zoomOffset);
  const orbitYawRef = useRef(orbitYaw);
  const draggingRef = useRef<{ active: boolean; lastX: number }>({ active: false, lastX: 0 });

  useEffect(() => {
    cameraAngleRef.current = cameraAngle;
    zoomOffsetRef.current = zoomOffset;
    orbitYawRef.current = orbitYaw;
  }, [cameraAngle, zoomOffset, orbitYaw]);

  useEffect(() => {
    const tick = () => {
      const d = new Date();
      setClockText(d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }));
    };
    tick();
    const id = setInterval(tick, 15000);
    return () => clearInterval(id);
  }, []);

  const activeSession = useMemo(
    () => sessions.find((s) => s.is_active) ?? sessions[0] ?? null,
    [sessions]
  );

  const loadCorrectionData = useCallback(async () => {
    try {
      const res = await fetch(`/api/pods/corrections?grade=${encodeURIComponent(gradeCode)}`);
      if (!res.ok) return;
      const data = (await res.json()) as {
        tableReady?: boolean;
        sessions?: CorrectionSession[];
        acks?: CorrectionAck[];
        enrolledStudents?: EnrolledStudent[];
        assignments?: AssignmentOption[];
      };
      setTableReady(data.tableReady !== false);
      setSessions(data.sessions ?? []);
      setAcks(data.acks ?? []);
      setEnrolledStudents(data.enrolledStudents ?? []);
      setAssignmentOptions(data.assignments ?? []);
    } catch {
      // Keep UI responsive
    }
  }, [gradeCode]);

  useEffect(() => {
    void loadCorrectionData();
  }, [loadCorrectionData]);

  // Real-time Pod Correction Broadcast + Presence Sync
  useEffect(() => {
    const ch = supabase.channel(`correction-pod:${gradeCode}`, {
      config: { presence: { key: viewerUserId } },
    });

    ch.on('presence', { event: 'sync' }, () => {
      const state = ch.presenceState() as Record<string, Array<{ fullName?: string; handRaised?: boolean }>>;
      const map: Record<string, { fullName: string; handRaised: boolean }> = {};
      Object.entries(state).forEach(([uid, list]) => {
        const latest = list[0];
        if (latest) {
          map[uid] = {
            fullName: latest.fullName || 'Learner',
            handRaised: Boolean(latest.handRaised),
          };
        }
      });
      setOnlineUsers(map);
    })
      .on('broadcast', { event: 'correction_update' }, (msg) => {
        const payload = msg.payload as { session?: CorrectionSession } | undefined;
        if (payload?.session) {
          setSessions((prev) => [payload.session!, ...prev.filter((s) => s.id !== payload.session!.id)]);
          speakGuidanceText(
            `New correction live: ${payload.session.title}. ${payload.session.problem_prompt}`
          );
        } else {
          void loadCorrectionData();
        }
      })
      .on('broadcast', { event: 'ack_update' }, () => {
        void loadCorrectionData();
      })
      .on('broadcast', { event: 'chat' }, (msg) => {
        const p = msg.payload as { sender?: string; text?: string } | undefined;
        if (p?.text) {
          setChatMessages((prev) => [
            ...prev.slice(-24),
            { id: `${Date.now()}-${Math.random()}`, sender: p.sender || 'Member', text: p.text! },
          ]);
        }
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await ch.track({ fullName: viewerName, handRaised });
        }
      });

    channelRef.current = ch;
    return () => {
      void supabase.removeChannel(ch);
      channelRef.current = null;
    };
  }, [supabase, gradeCode, viewerUserId, viewerName, handRaised, loadCorrectionData]);

  // Seated students: strictly real enrolled students (+ self if student) unless tutor enables visual seat preview
  const seatedRoster = useMemo(() => {
    const ackMap = new Map(acks.map((a) => [a.student_user_id, a]));
    const baseList: Array<{
      userId: string;
      fullName: string;
      shirtColor: string;
      hairColor: string;
      portraitSrc: string;
      isSelf: boolean;
      status: 'reviewing' | 'needs_help' | 'corrected';
      handRaised: boolean;
    }> = [];

    const seen = new Set<string>();
    if (role === 'student') {
      seen.add(viewerUserId);
      const myAck = ackMap.get(viewerUserId);
      baseList.push({
        userId: viewerUserId,
        fullName: viewerName,
        shirtColor: '#2563EB',
        hairColor: '#111827',
        portraitSrc: viewerAvatarSrc || getDefaultAvatar('student', viewerName).src,
        isSelf: true,
        status: myAck?.status ?? 'reviewing',
        handRaised,
      });
    }

    for (const s of enrolledStudents) {
      if (seen.has(s.userId)) continue;
      seen.add(s.userId);
      const ack = ackMap.get(s.userId);
      baseList.push({
        userId: s.userId,
        fullName: s.fullName,
        shirtColor: s.shirtColor,
        hairColor: s.hairColor,
        portraitSrc: s.portraitSrc,
        isSelf: false,
        status: ack?.status ?? 'reviewing',
        handRaised: Boolean(onlineUsers[s.userId]?.handRaised),
      });
    }

    if (role === 'tutor' && previewAllSeats && baseList.length < 12) {
      for (let idx = baseList.length; idx < 12; idx++) {
        const av = EDVOURA_AVATARS[idx % EDVOURA_AVATARS.length];
        baseList.push({
          userId: `preview-seat-${idx}`,
          fullName: `Seat ${idx + 1} Preview`,
          shirtColor: av.shirtColor,
          hairColor: av.hairColor,
          portraitSrc: av.src,
          isSelf: false,
          status: idx % 3 === 0 ? 'corrected' : idx % 3 === 1 ? 'reviewing' : 'needs_help',
          handRaised: false,
        });
      }
    }

    return baseList.slice(0, 12);
  }, [
    acks,
    enrolledStudents,
    handRaised,
    onlineUsers,
    previewAllSeats,
    role,
    viewerAvatarSrc,
    viewerName,
    viewerUserId,
  ]);

  const correctedCount = acks.filter((a) => a.status === 'corrected').length;
  const needsHelpCount = acks.filter((a) => a.status === 'needs_help').length;
  const liveOnlineCount = Math.max(1, Object.keys(onlineUsers).length);

  // Build Bright Daylight Terraced 3D Correction Studio (matching reference screenshot!)
  useEffect(() => {
    if (viewDim !== '3d' || !containerRef.current) return;
    const container = containerRef.current;
    const width = container.clientWidth || 900;
    const height = container.clientHeight || 520;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#E2E8F0');

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100);
    camera.position.set(0, 4.9, 10.6);
    camera.lookAt(0, 1.45, -1.6);

    const ambient = new THREE.AmbientLight('#FFFFFF', 1.75);
    const sunKey = new THREE.DirectionalLight('#FFFBEB', 1.25);
    sunKey.position.set(5, 11, 7);
    const fillLight = new THREE.DirectionalLight('#DBEAFE', 0.65);
    fillLight.position.set(-6, 5, 4);
    scene.add(ambient, sunKey, fillLight);

    // Warm Cream Back Wall + Cobalt Trim Molding + Floor Deck
    const creamWall = new THREE.MeshStandardMaterial({ color: '#F3F1EC', roughness: 0.85 });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(19.2, 6.4, 0.3), creamWall);
    backWall.position.set(0, 3.2, -3.95);
    scene.add(backWall);

    // Decorative Cobalt & Emerald Top Stripe along Back Wall
    const topBanner = new THREE.Mesh(
      new THREE.BoxGeometry(18.8, 0.24, 0.08),
      new THREE.MeshBasicMaterial({ color: '#1D4ED8' })
    );
    topBanner.position.set(0, 5.55, -3.77);
    scene.add(topBanner);

    // Front Royal Blue Studio Carpet Floor
    const blueFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(20, 15),
      new THREE.MeshStandardMaterial({ color: '#1D4ED8', roughness: 0.82 })
    );
    blueFloor.rotation.x = -Math.PI / 2;
    scene.add(blueFloor);

    // 3 Terraced Amphitheater Steps (Cobalt Risers + Warm Cream Decks)
    const riserMat = new THREE.MeshStandardMaterial({ color: '#1E40AF', roughness: 0.65 });
    const deckMat = new THREE.MeshStandardMaterial({ color: '#F5EFE6', roughness: 0.82 });
    const tier2Box = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.38, 4.6), riserMat);
    tier2Box.position.set(0, 0.19, -0.35);
    const tier2Top = new THREE.Mesh(new THREE.PlaneGeometry(15.5, 4.5), deckMat);
    tier2Top.rotation.x = -Math.PI / 2;
    tier2Top.position.set(0, 0.385, -0.35);
    scene.add(tier2Box, tier2Top);

    const tier3Box = new THREE.Mesh(new THREE.BoxGeometry(14.6, 0.38, 2.7), riserMat);
    tier3Box.position.set(0, 0.57, -1.55);
    const tier3Top = new THREE.Mesh(new THREE.PlaneGeometry(14.5, 2.6), deckMat);
    tier3Top.rotation.x = -Math.PI / 2;
    tier3Top.position.set(0, 0.765, -1.55);
    scene.add(tier3Box, tier3Top);

    // Tall Left & Right Daylight Windows with Sky, Clouds & Skyline
    const winTex = createBrightSkyWindowTexture();
    const winMat = new THREE.MeshBasicMaterial({ map: winTex });
    const leftWin = new THREE.Mesh(new THREE.PlaneGeometry(10.8, 5.2), winMat);
    leftWin.position.set(-7.6, 2.9, 0.6);
    leftWin.rotation.y = Math.PI / 2;
    const rightWin = new THREE.Mesh(new THREE.PlaneGeometry(10.8, 5.2), winMat);
    rightWin.position.set(7.6, 2.9, 0.6);
    rightWin.rotation.y = -Math.PI / 2;
    scene.add(leftWin, rightWin);

    // Twin Bright Polyhedral Indoor Plants on Tier Ends
    const potMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.7 });
    const leafMat = new THREE.MeshStandardMaterial({ color: '#16A34A', roughness: 0.75 });
    for (const px of [-6.35, 6.35]) {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.6, 12), potMat);
      pot.position.set(px, 0.68, -1.35);
      const leaves = new THREE.Mesh(new THREE.DodecahedronGeometry(0.54, 0), leafMat);
      leaves.position.set(px, 1.32, -1.35);
      scene.add(pot, leaves);
    }

    // 3 Back Wall Studio Monitors + Digital Wall Clock
    const stepIdx = activeSession?.current_step_index ?? 0;
    const stepsTotal = activeSession?.steps_json?.length || 3;
    const texLeft = createWallScreenTexture(
      'ASSIGNMENT',
      activeSession ? activeSession.subject_name.slice(0, 12).toUpperCase() : 'NO TASK',
      activeSession ? activeSession.title : 'Launch a correction session to guide the pod',
      '#38BDF8'
    );
    const texCenter = createWallScreenTexture(
      `LIVE REVIEWS · STEP ${Math.min(stepIdx + 1, stepsTotal)}/${stepsTotal}`,
      `${correctedCount} DONE`,
      activeSession?.problem_prompt || `${needsHelpCount} classmates waiting for walkthrough`,
      '#F5C518'
    );
    const texRight = createWallScreenTexture(
      'CLASSMATES HERE',
      `${seatedRoster.length} SEATED`,
      `${liveOnlineCount} online · ${skillPoints} SP`,
      '#10B981'
    );

    const monitors = [
      { x: -3.55, w: 2.55, h: 1.55, tex: texLeft },
      { x: 0.0, w: 3.35, h: 2.0, tex: texCenter },
      { x: 3.55, w: 2.55, h: 1.55, tex: texRight },
    ];
    for (const m of monitors) {
      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(m.w + 0.16, m.h + 0.16, 0.12),
        new THREE.MeshStandardMaterial({ color: '#0F172A' })
      );
      frame.position.set(m.x, 3.05, -3.72);
      const panel = new THREE.Mesh(
        new THREE.PlaneGeometry(m.w, m.h),
        new THREE.MeshBasicMaterial({ map: m.tex })
      );
      panel.position.set(m.x, 3.05, -3.65);
      scene.add(frame, panel);
    }

    // Center Digital Clock above Middle Monitor
    const clockTex = createWallScreenTexture('POD TIME', clockText, 'LIVE SYNC', '#38BDF8');
    const clockMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.25, 0.62),
      new THREE.MeshBasicMaterial({ map: clockTex })
    );
    clockMesh.position.set(0, 4.45, -3.64);
    scene.add(clockMesh);

    const disposableSprites: Array<{ tex: THREE.CanvasTexture; mat: THREE.SpriteMaterial }> = [];

    // Standing Tutor Edina (Left) + AI Tutor (Right)
    const edinaMesh = buildNeoBrutalistPerson({
      hoodieHex: '#0F172A',
      hairHex: TUTOR_EDINA_AVATAR.hairColor,
      isTutor: true,
    });
    edinaMesh.position.set(-5.75, 0.02, 2.55);
    edinaMesh.rotation.y = 0.65;
    scene.add(edinaMesh);
    const edinaBadge = createSeatBadgeSprite({
      name: 'Tutor Edina',
      isTutor: true,
      statusText: activeSession ? 'Guiding Corrections' : 'Ready to Review',
      statusColor: '#F5C518',
      portraitSrc: TUTOR_EDINA_AVATAR.src,
    });
    edinaBadge.sprite.position.set(-5.75, 2.15, 2.55);
    scene.add(edinaBadge.sprite);
    disposableSprites.push({ tex: edinaBadge.tex, mat: edinaBadge.mat });

    const aiMentor = EDVOURA_AVATARS[5];
    const aiMesh = buildNeoBrutalistPerson({
      hoodieHex: '#1E293B',
      hairHex: aiMentor.hairColor,
      isTutor: true,
    });
    aiMesh.position.set(5.75, 0.02, 2.55);
    aiMesh.rotation.y = -0.65;
    scene.add(aiMesh);
    const aiBadge = createSeatBadgeSprite({
      name: 'AI Tutor',
      isTutor: true,
      statusText: 'Ask anytime',
      statusColor: '#10B981',
      portraitSrc: aiMentor.src,
    });
    aiBadge.sprite.position.set(5.75, 2.15, 2.55);
    scene.add(aiBadge.sprite);
    disposableSprites.push({ tex: aiBadge.tex, mat: aiBadge.mat });

    // All 12 Terraced Student Desks (Beechwood Desk + Laptop + Mug + Mini Plant + Swivel Chair)
    const woodMat = new THREE.MeshStandardMaterial({ color: '#B47B44', roughness: 0.62 });
    const metalMat = new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.45 });
    const laptopMat = new THREE.MeshStandardMaterial({ color: '#E2E8F0', metalness: 0.35, roughness: 0.3 });
    const screenGlowMat = new THREE.MeshBasicMaterial({ color: '#7DD3FC' });
    const mugMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.35 });
    const miniPotMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.5 });
    const miniPlantMat = new THREE.MeshStandardMaterial({ color: '#22C55E', roughness: 0.7 });

    const avatarEntries: Array<{ userId: string; group: THREE.Group; baseY: number }> = [];

    DESK_COORDS.forEach((coord, idx) => {
      const seat = seatedRoster[idx] ?? null;
      const station = new THREE.Group();
      station.position.set(coord.x, coord.y, coord.z);

      // Beechwood tabletop
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.07, 0.66), woodMat);
      top.position.set(0, 0.7, 0);
      station.add(top);

      // Desk legs
      for (const lx of [-0.58, 0.58]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.68, 0.52), woodMat);
        leg.position.set(lx, 0.34, 0);
        station.add(leg);
      }

      // Open Silver Laptop on Desk
      const lapBase = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.025, 0.28), laptopMat);
      lapBase.position.set(0, 0.75, 0.06);
      const lapLid = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.27, 0.025), laptopMat);
      lapLid.position.set(0, 0.88, -0.07);
      lapLid.rotation.x = 0.2;
      const lapScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.37, 0.22), screenGlowMat);
      lapScreen.position.set(0, 0.88, -0.055);
      lapScreen.rotation.x = 0.2;
      station.add(lapBase, lapLid, lapScreen);

      // Ceramic Mug + Mini Plant on Desk Corner (matching screenshot props!)
      const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.09, 10), mugMat);
      mug.position.set(0.44, 0.78, 0.06);
      const sPot = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.04, 0.08, 10), miniPotMat);
      sPot.position.set(-0.46, 0.78, -0.06);
      const sLeaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.075, 0), miniPlantMat);
      sLeaf.position.set(-0.46, 0.86, -0.06);
      station.add(mug, sPot, sLeaf);

      // Swivel chair + stem
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.42, 8), metalMat);
      stem.position.set(0, 0.21, 0.5);
      const baseRing = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 12), metalMat);
      baseRing.position.set(0, 0.02, 0.5);
      const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.42, 0.06), metalMat);
      chairBack.position.set(0, 0.74, 0.66);
      station.add(stem, baseRing, chairBack);

      if (seat) {
        const studentMesh = buildNeoBrutalistPerson({
          hoodieHex: seat.shirtColor,
          hairHex: seat.hairColor,
        });
        studentMesh.position.set(0, 0, 0.36);
        studentMesh.rotation.y = Math.PI;
        station.add(studentMesh);
        avatarEntries.push({ userId: seat.userId, group: studentMesh, baseY: 0 });

        const statusMap = {
          corrected: { text: 'Corrected ✓', color: '#34D399' },
          needs_help: { text: 'Need Help ✋', color: '#FBBF24' },
          reviewing: { text: activeSession ? 'Reviewing Step' : 'In Pod Seat', color: '#93C5FD' },
        }[seat.status];

        const badge = createSeatBadgeSprite({
          name: seat.fullName.split(' ')[0] || 'Student',
          isSelf: seat.isSelf,
          statusText: seat.handRaised ? 'Hand Raised ✋' : statusMap.text,
          statusColor: seat.handRaised ? '#FBBF24' : statusMap.color,
          portraitSrc: seat.portraitSrc,
        });
        badge.sprite.position.set(0, 1.92, 0.36);
        station.add(badge.sprite);
        disposableSprites.push({ tex: badge.tex, mat: badge.mat });
      }

      scene.add(station);
    });

    const handleResize = () => {
      if (!container || !renderer) return;
      const w = container.clientWidth || 900;
      const h = container.clientHeight || 520;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    const clock = new THREE.Clock();
    const targetCamPos = new THREE.Vector3();
    const targetLook = new THREE.Vector3();
    let frameId = 0;

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();
      const yaw = orbitYawRef.current;
      const zoom = zoomOffsetRef.current;

      if (cameraAngleRef.current === 'above') {
        targetCamPos.set(Math.sin(yaw) * 4, 11.4 + zoom, 5.2 + zoom * 0.5);
        targetLook.set(0, 0.5, 0.2);
      } else {
        const radius = Math.max(5.5, 10.6 + zoom);
        targetCamPos.set(Math.sin(yaw) * radius, 4.75 + zoom * 0.18, Math.cos(yaw) * radius);
        targetLook.set(0, 1.45, -1.6);
      }

      camera.position.lerp(targetCamPos, 0.1);
      camera.lookAt(targetLook);

      edinaMesh.position.y = 0.02 + Math.sin(elapsed * 2) * 0.025;
      aiMesh.position.y = 0.02 + Math.cos(elapsed * 2) * 0.025;

      avatarEntries.forEach((entry, idx) => {
        entry.group.position.y = entry.baseY + Math.sin(elapsed * 2 + idx * 0.5) * 0.015;
      });

      renderer?.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', handleResize);
      winTex.dispose();
      texLeft.dispose();
      texCenter.dispose();
      texRight.dispose();
      clockTex.dispose();
      disposableSprites.forEach((s) => {
        s.tex.dispose();
        s.mat.dispose();
      });
      renderer?.dispose();
    };
  }, [
    viewDim,
    seatedRoster,
    activeSession,
    correctedCount,
    needsHelpCount,
    liveOnlineCount,
    skillPoints,
    clockText,
  ]);

  const handleSelectAssignment = (assignmentId: string) => {
    setSelectedAssignmentId(assignmentId);
    const match = assignmentOptions.find((a) => a.id === assignmentId);
    if (match) {
      setDraftTitle(match.title);
      setDraftSubject(match.subjectName);
      setDraftPrompt(match.instructions || `Walkthrough & corrections for ${match.title}`);
    }
  };

  const handleGenerateAiSteps = async () => {
    if (!draftTitle.trim() && !draftPrompt.trim()) {
      setStatusMessage('Enter an assignment title or question prompt first.');
      return;
    }
    setIsAiDrafting(true);
    setStatusMessage(null);
    try {
      const res = await fetch('/api/pods/corrections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'ai_draft',
          gradeLevelCode: gradeCode,
          title: draftTitle,
          subjectName: draftSubject,
          problemPrompt: draftPrompt,
          commonMistake: draftMistake,
        }),
      });
      const json = (await res.json()) as {
        draft?: { commonMistake: string; modelSolution: string; steps: CorrectionStep[] };
      };
      if (json.draft) {
        if (!draftMistake.trim()) setDraftMistake(json.draft.commonMistake);
        setDraftSolution(json.draft.modelSolution);
        setDraftSteps(json.draft.steps);
        setStatusMessage('AI Tutor generated 3 structured correction steps!');
      }
    } finally {
      setIsAiDrafting(false);
    }
  };

  const handlePublishSession = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsPublishing(true);
    setStatusMessage(null);
    try {
      const res = await fetch('/api/pods/corrections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create',
          gradeLevelCode: gradeCode,
          assignmentId: selectedAssignmentId || null,
          title: draftTitle,
          subjectName: draftSubject,
          problemPrompt: draftPrompt,
          commonMistake: draftMistake,
          modelSolution: draftSolution,
          steps: draftSteps,
        }),
      });
      const json = (await res.json()) as { session?: CorrectionSession; error?: string };
      if (!res.ok) {
        setStatusMessage(json.error || 'Could not publish correction session.');
        return;
      }
      if (json.session) {
        setSessions((prev) => [json.session!, ...prev.filter((s) => s.id !== json.session!.id)]);
        await channelRef.current?.send({
          type: 'broadcast',
          event: 'correction_update',
          payload: { session: json.session },
        });
        setStatusMessage('Correction Pod launched live to all students in this class!');
        setActiveDrawer('steps');
      }
    } finally {
      setIsPublishing(false);
    }
  };

  const handleChangeStep = async (nextIdx: number) => {
    if (!activeSession || role !== 'tutor') return;
    const bounded = Math.max(0, Math.min(nextIdx, Math.max(0, (activeSession.steps_json?.length || 1) - 1)));
    const updatedLocal = { ...activeSession, current_step_index: bounded };
    setSessions((prev) => prev.map((s) => (s.id === activeSession.id ? updatedLocal : s)));

    await fetch('/api/pods/corrections', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'step', sessionId: activeSession.id, stepIndex: bounded }),
    });
    await channelRef.current?.send({
      type: 'broadcast',
      event: 'correction_update',
      payload: { session: updatedLocal },
    });
  };

  const handleStudentStatus = async (status: 'reviewing' | 'needs_help' | 'corrected') => {
    if (!activeSession || role !== 'student') return;
    if (status === 'needs_help') setHandRaised(true);
    if (status === 'corrected') setHandRaised(false);

    const res = await fetch('/api/pods/corrections', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'ack',
        sessionId: activeSession.id,
        status,
        studentNote: retryNote.trim() || undefined,
      }),
    });
    const json = (await res.json().catch(() => ({}))) as {
      awardedSp?: number;
      skillPoints?: number;
    };
    if (typeof json.skillPoints === 'number') setSkillPoints(json.skillPoints);
    if (status === 'corrected') {
      speakGuidanceText(
        json.awardedSp
          ? 'Awesome correction! Ten Skill Points added to your profile!'
          : 'Correction logged!'
      );
      setStatusMessage(
        json.awardedSp ? `Marked Corrected! +${json.awardedSp} SP earned.` : 'Marked Corrected!'
      );
    } else if (status === 'needs_help') {
      setStatusMessage('Hand raised! Your tutor can see you need help on this step.');
    }
    await channelRef.current?.send({ type: 'broadcast', event: 'ack_update', payload: {} });
    await loadCorrectionData();
  };

  const handleSubmitFix = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!retryNote.trim() && !retryFile) return;
    setIsSubmittingFix(true);
    setFixResult(null);
    try {
      let filePath = '';
      if (retryFile) {
        const safe = `${Date.now()}-${retryFile.name.replace(/[^a-zA-Z0-9._-]/g, '-')}`;
        const path = `quick-submissions/${viewerUserId}/${safe}`;
        const { error } = await supabase.storage.from('student-work').upload(path, retryFile);
        if (!error) filePath = path;
      }

      const res = await fetch('/api/ai/grade-assignment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: activeSession?.subject_name || 'Correction Practice',
          title: `Correction: ${activeSession?.title || 'Assignment Fix'}`,
          answerText: retryNote.trim(),
          attachmentName: retryFile?.name,
          attachmentPath: filePath || undefined,
        }),
      });
      const json = (await res.json()) as {
        grading?: { score?: number; feedback?: string };
        skillPoints?: number;
      };
      if (typeof json.skillPoints === 'number') setSkillPoints(json.skillPoints);
      if (json.grading) {
        setFixResult({ score: json.grading.score, feedback: json.grading.feedback });
      }
      if (activeSession) {
        await handleStudentStatus('corrected');
      }
      setRetryFile(null);
    } finally {
      setIsSubmittingFix(false);
    }
  };

  const sendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed) return;
    setChatInput('');
    const sender = viewerName.split(' ')[0] || 'Member';
    setChatMessages((prev) => [...prev.slice(-24), { id: `${Date.now()}`, sender, text: trimmed }]);
    await channelRef.current?.send({
      type: 'broadcast',
      event: 'chat',
      payload: { sender, text: trimmed },
    });
  };

  const currentStep =
    activeSession?.steps_json?.[activeSession.current_step_index] ??
    activeSession?.steps_json?.[0] ??
    null;

  return (
    <div className="rounded-[24px] border-[3px] border-dark bg-white shadow-[8px_8px_0px_#060E1C] overflow-hidden flex flex-col">
      {/* Compact Studio Header matching Reference Top Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#091326] text-white border-b-[3px] border-dark">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-black text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </Link>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-heading font-black text-sm sm:text-base tracking-tight truncate">
                {gradeCode.replace('_', ' ').toUpperCase()} Correction Pod
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                {liveOnlineCount} ONLINE · {seatedRoster.length} SEATED
              </span>
            </div>
            <p className="text-[11px] text-slate-300 truncate">
              {activeSession
                ? `Reviewing: ${activeSession.title} (${activeSession.subject_name})`
                : 'Group assignment review & step-by-step live corrections'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {role === 'tutor' && (
            <>
              <select
                value={gradeCode}
                onChange={(e) => setGradeCode(e.target.value)}
                aria-label="Target grade class"
                className="rounded-xl bg-slate-800 border border-slate-600 px-2.5 py-1.5 text-xs font-bold text-white"
              >
                {Array.from({ length: 12 }, (_, i) => i + 1).map((g) => (
                  <option key={g} value={`grade_${g}`}>
                    Grade {g}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setPreviewAllSeats((v) => !v)}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-extrabold border ${
                  previewAllSeats
                    ? 'bg-yellow text-dark border-yellow'
                    : 'bg-white/10 text-white border-white/20'
                }`}
              >
                {previewAllSeats ? '12-Seat Preview: ON' : 'Preview 12 Seats'}
              </button>
            </>
          )}

          <div className="inline-flex rounded-xl bg-slate-800 p-0.5 border border-slate-700">
            <button
              type="button"
              onClick={() => setCameraAngle('room')}
              className={`px-2.5 py-1 rounded-lg text-xs font-extrabold ${
                cameraAngle === 'room' ? 'bg-blue-600 text-white' : 'text-slate-300'
              }`}
            >
              Room
            </button>
            <button
              type="button"
              onClick={() => setCameraAngle('above')}
              className={`px-2.5 py-1 rounded-lg text-xs font-extrabold ${
                cameraAngle === 'above' ? 'bg-blue-600 text-white' : 'text-slate-300'
              }`}
            >
              From above
            </button>
          </div>

          <span className="hidden sm:inline-flex items-center rounded-xl bg-amber-400 text-dark px-3 py-1 text-xs font-black">
            ⚡ {skillPoints} SP
          </span>
        </div>
      </div>

      {!tableReady && (
        <div className="px-4 py-2 bg-amber-50 border-b border-amber-200 text-xs font-bold text-amber-900">
          Sync Notice: Run{' '}
          <code>supabase/migrations/20261217140000_assignment_correction_pods.sql</code> in Supabase
          SQL Editor to persist Correction Pod history across logins. Live broadcasts still sync in real time.
        </div>
      )}

      {/* Main 3D Stage + Optional Slide-over Workspace */}
      <div className="relative flex flex-col lg:flex-row bg-[#E2E8F0]">
        <div
          className="relative flex-1 h-[470px] sm:h-[540px] cursor-grab active:cursor-grabbing select-none"
          onPointerDown={(e) => {
            draggingRef.current = { active: true, lastX: e.clientX };
          }}
          onPointerMove={(e) => {
            if (!draggingRef.current.active) return;
            const dx = e.clientX - draggingRef.current.lastX;
            draggingRef.current.lastX = e.clientX;
            setOrbitYaw((y) => Math.max(-0.85, Math.min(0.85, y - dx * 0.004)));
          }}
          onPointerUp={() => {
            draggingRef.current.active = false;
          }}
          onPointerLeave={() => {
            draggingRef.current.active = false;
          }}
        >
          {viewDim === '3d' ? (
            <div ref={containerRef} className="w-full h-full" />
          ) : (
            <div className="w-full h-full bg-[#F5EFE6] p-6 overflow-y-auto">
              <div className="max-w-3xl mx-auto space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-2xl border-2 border-dark bg-white p-3 text-center">
                    <p className="text-[10px] font-black uppercase text-slate-500">Assignment</p>
                    <p className="text-sm font-black text-dark truncate">
                      {activeSession?.title || 'None active'}
                    </p>
                  </div>
                  <div className="rounded-2xl border-2 border-dark bg-blue-600 p-3 text-center text-white">
                    <p className="text-[10px] font-black uppercase text-blue-100">Corrected</p>
                    <p className="text-xl font-black">{correctedCount}</p>
                  </div>
                  <div className="rounded-2xl border-2 border-dark bg-emerald-400 p-3 text-center text-dark">
                    <p className="text-[10px] font-black uppercase">Seated Classmates</p>
                    <p className="text-xl font-black">{seatedRoster.length}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {seatedRoster.map((seat) => (
                    <div
                      key={seat.userId}
                      className={`rounded-2xl border-2 p-3 bg-white flex flex-col items-center text-center ${
                        seat.isSelf ? 'border-blue-600 ring-2 ring-blue-300' : 'border-dark'
                      }`}
                    >
                      <img
                        src={seat.portraitSrc}
                        alt={seat.fullName}
                        className="w-12 h-12 rounded-full object-cover border-2 border-dark mb-2"
                      />
                      <p className="text-xs font-black text-dark truncate w-full">{seat.fullName}</p>
                      <span className="mt-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        {seat.status.replace('_', ' ')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Bottom Hint + Zoom Controls (bottom right of canvas) */}
          <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap gap-2">
            <span className="rounded-full bg-slate-900/85 text-white px-3 py-1 text-[11px] font-extrabold shadow">
              {activeSession ? `Active: ${activeSession.subject_name}` : 'Waiting for Tutor Prompt'}
            </span>
            {needsHelpCount > 0 && (
              <span className="rounded-full bg-amber-400 text-dark border border-dark px-3 py-1 text-[11px] font-black shadow">
                ✋ {needsHelpCount} Need Help
              </span>
            )}
          </div>

          <div className="absolute right-3 bottom-24 flex flex-col gap-1.5 z-10">
            <button
              type="button"
              onClick={() => setZoomOffset((z) => Math.max(-3.5, z - 1.1))}
              title="Zoom in"
              className="w-9 h-9 rounded-xl bg-slate-900/90 text-white border border-white/20 flex items-center justify-center hover:bg-slate-800 shadow"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoomOffset((z) => Math.min(3.5, z + 1.1))}
              title="Zoom out"
              className="w-9 h-9 rounded-xl bg-slate-900/90 text-white border border-white/20 flex items-center justify-center hover:bg-slate-800 shadow"
            >
              <Minus className="w-4 h-4" />
            </button>
          </div>

          {/* 2D | 3D Toggle Pill */}
          <div className="absolute left-3 bottom-24 z-10 inline-flex rounded-xl bg-white/95 p-0.5 border-2 border-dark shadow">
            <button
              type="button"
              onClick={() => setViewDim('2d')}
              className={`px-2.5 py-1 rounded-lg text-xs font-black ${
                viewDim === '2d' ? 'bg-blue-600 text-white' : 'text-dark'
              }`}
            >
              2D
            </button>
            <button
              type="button"
              onClick={() => setViewDim('3d')}
              className={`px-2.5 py-1 rounded-lg text-xs font-black ${
                viewDim === '3d' ? 'bg-blue-600 text-white' : 'text-dark'
              }`}
            >
              3D
            </button>
          </div>

          {/* Bottom Frosted Dock Bar (Webbo3 Pod Office style) */}
          <div className="absolute inset-x-3 bottom-3 z-20 rounded-2xl bg-white/95 backdrop-blur-md border-[2.5px] border-dark shadow-[4px_4px_0px_#060E1C] px-3 py-2 flex items-center gap-3 overflow-x-auto">
            <div className="flex items-center gap-1.5 pr-3 border-r border-slate-200 shrink-0">
              <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 mr-1 hidden sm:inline">
                Correction
              </span>
              <DockIcon
                icon={FileText}
                label="Brief"
                color="bg-sky-500 text-white"
                active={activeDrawer === 'brief'}
                onClick={() => setActiveDrawer(activeDrawer === 'brief' ? null : 'brief')}
              />
              <DockIcon
                icon={Sparkles}
                label="Steps"
                color="bg-blue-600 text-white"
                active={activeDrawer === 'steps'}
                onClick={() => setActiveDrawer(activeDrawer === 'steps' ? null : 'steps')}
              />
              {role === 'student' ? (
                <DockIcon
                  icon={Upload}
                  label="Submit Fix"
                  color="bg-indigo-600 text-white"
                  active={activeDrawer === 'submit'}
                  onClick={() => setActiveDrawer(activeDrawer === 'submit' ? null : 'submit')}
                />
              ) : (
                <DockIcon
                  icon={ClipboardList}
                  label="Launch"
                  color="bg-amber-400 text-dark"
                  active={activeDrawer === 'tutor_builder'}
                  onClick={() =>
                    setActiveDrawer(activeDrawer === 'tutor_builder' ? null : 'tutor_builder')
                  }
                />
              )}
              <DockIcon
                icon={Users}
                label="Classmates"
                color="bg-slate-700 text-white"
                active={activeDrawer === 'roster'}
                onClick={() => setActiveDrawer(activeDrawer === 'roster' ? null : 'roster')}
              />
            </div>

            {role === 'student' && (
              <div className="flex items-center gap-1.5 pr-3 border-r border-slate-200 shrink-0">
                <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 mr-1 hidden sm:inline">
                  Tools
                </span>
                <LinkDockIcon href="/dash/student/vocabulary" icon={BookMarked} label="Word Atlas" color="bg-pink-500 text-white" />
                <LinkDockIcon href="/dash/student/math-studio" icon={Calculator} label="Math Lab" color="bg-amber-500 text-dark" />
                <LinkDockIcon href="/dash/student/anatomy-lab" icon={Cog} label="STEM Lab" color="bg-cyan-500 text-dark" />
                <LinkDockIcon href="/dash/student/library" icon={BookOpen} label="Library" color="bg-emerald-500 text-white" />
              </div>
            )}

            <div className="flex items-center gap-1.5 shrink-0 ml-auto">
              <DockIcon
                icon={MessageCircle}
                label="Pod Chat"
                color="bg-orange-500 text-white"
                active={activeDrawer === 'chat'}
                onClick={() => setActiveDrawer(activeDrawer === 'chat' ? null : 'chat')}
              />
              {currentStep && (
                <DockIcon
                  icon={Volume2}
                  label="AI Read"
                  color="bg-emerald-600 text-white"
                  onClick={() =>
                    speakGuidanceText(`${currentStep.stepTitle}. ${currentStep.detail}`)
                  }
                />
              )}
              {role === 'student' && activeSession && (
                <>
                  <button
                    type="button"
                    onClick={() => void handleStudentStatus('needs_help')}
                    className={`px-3 py-1.5 rounded-xl border-2 border-dark text-xs font-black flex items-center gap-1 ${
                      handRaised ? 'bg-amber-400 text-dark' : 'bg-amber-100 text-dark hover:bg-amber-200'
                    }`}
                  >
                    <Hand className="w-3.5 h-3.5" /> Help
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleStudentStatus('corrected')}
                    className="px-3 py-1.5 rounded-xl border-2 border-dark bg-emerald-400 hover:bg-emerald-500 text-dark text-xs font-black flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Corrected (+10 SP)
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Slide-over Interactive Drawer */}
        {activeDrawer && (
          <aside className="w-full lg:w-[390px] border-t-[3px] lg:border-t-0 lg:border-l-[3px] border-dark bg-white p-5 overflow-y-auto max-h-[540px] space-y-4">
            <div className="flex items-center justify-between gap-2 pb-2 border-b-2 border-slate-100">
              <h2 className="text-sm font-black uppercase tracking-wider text-dark">
                {activeDrawer === 'brief' && 'Assignment Question Brief'}
                {activeDrawer === 'steps' && 'Live Correction Walkthrough'}
                {activeDrawer === 'submit' && 'Submit Corrected Attempt'}
                {activeDrawer === 'chat' && 'Pod Correction Chat'}
                {activeDrawer === 'tutor_builder' && 'Launch Group Correction'}
                {activeDrawer === 'roster' && `Seated Classmates (${seatedRoster.length})`}
              </h2>
              <button
                type="button"
                onClick={() => setActiveDrawer(null)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {statusMessage && (
              <div className="rounded-xl border-2 border-emerald-500 bg-emerald-50 p-3 text-xs font-bold text-emerald-950">
                {statusMessage}
              </div>
            )}

            {activeDrawer === 'brief' && (
              <div className="space-y-3 text-sm">
                {activeSession ? (
                  <>
                    <div className="rounded-xl bg-slate-50 border-2 border-dark p-3">
                      <p className="text-[10px] font-black uppercase text-slate-500">
                        {activeSession.subject_name}
                      </p>
                      <p className="font-black text-dark text-base mt-0.5">{activeSession.title}</p>
                    </div>
                    <div>
                      <p className="text-xs font-black uppercase text-slate-500 mb-1">
                        Question / Problem
                      </p>
                      <p className="text-xs font-semibold text-dark/90 whitespace-pre-line bg-sky-50 border border-sky-200 rounded-xl p-3">
                        {activeSession.problem_prompt}
                      </p>
                    </div>
                    {activeSession.common_mistake && (
                      <div>
                        <p className="text-xs font-black uppercase text-rose-600 mb-1">
                          Common Mistake to Avoid
                        </p>
                        <p className="text-xs font-semibold text-rose-900 bg-rose-50 border border-rose-200 rounded-xl p-3">
                          {activeSession.common_mistake}
                        </p>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-xs text-slate-500 font-semibold italic">
                    No active assignment correction session has been published for{' '}
                    {gradeCode.replace('_', ' ')} yet.
                  </p>
                )}
              </div>
            )}

            {activeDrawer === 'steps' && (
              <div className="space-y-3">
                {activeSession ? (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-blue-700">
                        Step {Math.min(activeSession.current_step_index + 1, activeSession.steps_json?.length || 1)}{' '}
                        of {activeSession.steps_json?.length || 1}
                      </span>
                      {role === 'tutor' && (
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleChangeStep(activeSession.current_step_index - 1)}
                            className="px-2.5 py-1 rounded-lg border border-dark text-xs font-bold hover:bg-slate-100"
                          >
                            Prev
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleChangeStep(activeSession.current_step_index + 1)}
                            className="px-2.5 py-1 rounded-lg border border-dark bg-yellow text-xs font-black"
                          >
                            Next Step
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="space-y-2.5">
                      {(activeSession.steps_json || []).map((st, idx) => {
                        const isCurr = idx === activeSession.current_step_index;
                        return (
                          <div
                            key={idx}
                            className={`rounded-xl border-2 p-3 transition-all ${
                              isCurr
                                ? 'border-blue-600 bg-blue-50 shadow-[3px_3px_0px_#060E1C]'
                                : 'border-slate-200 bg-white opacity-80'
                            }`}
                          >
                            <p className="text-xs font-black text-dark">{st.stepTitle}</p>
                            <p className="text-xs font-medium text-slate-700 mt-1">{st.detail}</p>
                            {st.checkQuestion && (
                              <p className="mt-2 text-[11px] font-bold text-indigo-700 flex items-start gap-1">
                                <HelpCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                                {st.checkQuestion}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <div className="rounded-xl border-2 border-emerald-300 bg-emerald-50 p-3">
                      <p className="text-[10px] font-black uppercase text-emerald-800 mb-1">
                        Complete Model Solution
                      </p>
                      <p className="text-xs font-semibold text-emerald-950 whitespace-pre-line">
                        {activeSession.model_solution}
                      </p>
                    </div>
                  </>
                ) : (
                  <div className="rounded-xl border-2 border-dashed border-slate-300 p-6 text-center text-xs text-slate-600 font-semibold">
                    {role === 'tutor'
                      ? 'Click "Launch" on the dock below to start a group correction session.'
                      : 'Your tutor has not started a live correction session for this class yet.'}
                  </div>
                )}
              </div>
            )}

            {activeDrawer === 'submit' && role === 'student' && (
              <form onSubmit={handleSubmitFix} className="space-y-3">
                <p className="text-xs font-semibold text-slate-600">
                  Write out your corrected working or upload a photo of your corrected solution to verify with AI Auto-Grading.
                </p>
                <textarea
                  value={retryNote}
                  onChange={(e) => setRetryNote(e.target.value)}
                  rows={4}
                  placeholder="Type your corrected answer steps here..."
                  className="w-full rounded-xl border-2 border-dark p-3 text-xs font-semibold"
                />
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                  onChange={(e) => setRetryFile(e.target.files?.[0] ?? null)}
                  className="text-xs font-bold"
                />
                <button
                  type="submit"
                  disabled={isSubmittingFix}
                  className="w-full py-2.5 rounded-xl border-2 border-dark bg-yellow font-black text-xs uppercase tracking-wider shadow-[3px_3px_0px_#060E1C]"
                >
                  {isSubmittingFix ? 'Checking Fix...' : 'Verify Correction & Submit'}
                </button>
                {fixResult && (
                  <div className="rounded-xl border-2 border-emerald-400 bg-emerald-50 p-3 space-y-1">
                    <p className="text-xs font-black text-emerald-900">
                      Correction Score: {fixResult.score}%
                    </p>
                    <p className="text-xs font-medium text-emerald-800">{fixResult.feedback}</p>
                  </div>
                )}
              </form>
            )}

            {activeDrawer === 'tutor_builder' && role === 'tutor' && (
              <form onSubmit={handlePublishSession} className="space-y-3">
                {assignmentOptions.length > 0 && (
                  <div>
                    <label className="text-[10px] font-black uppercase text-slate-500">
                      Prefill From Existing Assignment (Optional)
                    </label>
                    <select
                      value={selectedAssignmentId}
                      onChange={(e) => handleSelectAssignment(e.target.value)}
                      className="mt-1 w-full rounded-xl border-2 border-dark px-3 py-2 text-xs font-bold bg-white"
                    >
                      <option value="">-- Custom Group Correction --</option>
                      {assignmentOptions.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.title} ({a.subjectName})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-black uppercase text-slate-500">Subject</label>
                    <input
                      value={draftSubject}
                      onChange={(e) => setDraftSubject(e.target.value)}
                      className="mt-1 w-full rounded-xl border-2 border-dark px-3 py-2 text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase text-slate-500">Title</label>
                    <input
                      value={draftTitle}
                      onChange={(e) => setDraftTitle(e.target.value)}
                      placeholder="e.g. Fractions Exercise 4"
                      required
                      className="mt-1 w-full rounded-xl border-2 border-dark px-3 py-2 text-xs font-bold"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-500">
                    Question / Problem Under Review
                  </label>
                  <textarea
                    value={draftPrompt}
                    onChange={(e) => setDraftPrompt(e.target.value)}
                    rows={2}
                    required
                    placeholder="Paste the exact assignment question..."
                    className="mt-1 w-full rounded-xl border-2 border-dark p-2.5 text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-rose-600">
                    Common Mistake Seen
                  </label>
                  <input
                    value={draftMistake}
                    onChange={(e) => setDraftMistake(e.target.value)}
                    placeholder="e.g. Adding denominators directly"
                    className="mt-1 w-full rounded-xl border-2 border-dark px-3 py-2 text-xs font-semibold"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => void handleGenerateAiSteps()}
                  disabled={isAiDrafting}
                  className="w-full py-2 rounded-xl border-2 border-dark bg-sky-100 hover:bg-sky-200 text-xs font-black text-dark flex items-center justify-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {isAiDrafting ? 'Drafting Worked Steps...' : 'AI Draft 3 Worked Steps'}
                </button>
                <div>
                  <label className="text-[10px] font-black uppercase text-emerald-700">
                    Model Solution
                  </label>
                  <textarea
                    value={draftSolution}
                    onChange={(e) => setDraftSolution(e.target.value)}
                    rows={3}
                    required
                    placeholder="Step-by-step correct answer..."
                    className="mt-1 w-full rounded-xl border-2 border-dark p-2.5 text-xs font-semibold"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isPublishing}
                  className="w-full py-2.5 rounded-xl border-2 border-dark bg-yellow hover:bg-yellow/90 text-dark font-black text-xs uppercase tracking-wider shadow-[3px_3px_0px_#060E1C]"
                >
                  {isPublishing ? 'Broadcasting to Pod...' : 'Launch Live Correction Pod'}
                </button>
              </form>
            )}

            {activeDrawer === 'roster' && (
              <div className="space-y-2">
                {seatedRoster.length === 0 ? (
                  <p className="text-xs text-slate-500 italic">
                    No students enrolled in {gradeCode.replace('_', ' ')} yet.
                  </p>
                ) : (
                  seatedRoster.map((s) => (
                    <div
                      key={s.userId}
                      className="flex items-center justify-between gap-2 rounded-xl border-2 border-slate-200 p-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={s.portraitSrc}
                          alt={s.fullName}
                          className="w-9 h-9 rounded-full object-cover border border-dark"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-black text-dark truncate">{s.fullName}</p>
                          <p className="text-[10px] font-bold text-slate-500">
                            {s.handRaised ? 'Hand Raised ✋' : s.status.replace('_', ' ')}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                          s.status === 'corrected'
                            ? 'bg-emerald-100 text-emerald-800'
                            : s.status === 'needs_help'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-sky-100 text-sky-800'
                        }`}
                      >
                        {s.status.replace('_', ' ')}
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeDrawer === 'chat' && (
              <div className="flex flex-col h-[340px]">
                <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                  {chatMessages.map((m) => (
                    <div key={m.id} className="rounded-xl bg-slate-50 border border-slate-200 p-2.5 text-xs">
                      <span className="font-black text-blue-700">{m.sender}: </span>
                      <span className="font-medium text-dark">{m.text}</span>
                    </div>
                  ))}
                </div>
                <form onSubmit={sendChat} className="mt-2 flex gap-2">
                  <input
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Ask about a correction step..."
                    className="flex-1 rounded-xl border-2 border-dark px-3 py-2 text-xs font-semibold"
                  />
                  <button
                    type="submit"
                    className="px-3 py-2 rounded-xl border-2 border-dark bg-blue-600 text-white"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}

function DockIcon({
  icon: Icon,
  label,
  color,
  active,
  onClick,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  color: string;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-xl transition-all shrink-0 ${
        active ? 'bg-slate-100 ring-2 ring-blue-600' : 'hover:bg-slate-100'
      }`}
    >
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center border border-dark/20 ${color}`}>
        <Icon className="w-4 h-4" />
      </div>
      <span className="text-[9px] font-extrabold text-dark">{label}</span>
    </button>
  );
}

function LinkDockIcon({
  href,
  icon: Icon,
  label,
  color,
}: {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  color: string;
}) {
  return (
    <Link
      href={href}
      className="flex flex-col items-center gap-0.5 px-2 py-1 rounded-xl hover:bg-slate-100 transition-all shrink-0"
    >
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center border border-dark/20 ${color}`}>
        <Icon className="w-4 h-4" />
      </div>
      <span className="text-[9px] font-extrabold text-dark">{label}</span>
    </Link>
  );
}
