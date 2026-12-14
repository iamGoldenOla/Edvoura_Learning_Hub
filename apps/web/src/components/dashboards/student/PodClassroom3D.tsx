'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  Hand,
  Smile,
  MessageSquare,
  Maximize2,
  Minimize2,
  Sparkles,
  Send,
  Volume2,
  Users,
  CheckCircle2,
  Award,
} from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import { speakGuidanceText } from '@/lib/voice/speak';

export interface PodAvatarSeat {
  userId: string;
  fullName: string;
  isSelf?: boolean;
  shirtColor?: string;
  hairColor?: string;
  handRaised?: boolean;
  emote?: string | null;
  pointsContributed?: number;
}

interface PodClassroom3DProps {
  podId: string;
  podName: string;
  gradeLabel: string;
  studentUserId: string;
  studentName: string;
  progressPercent: number;
  pendingTasks: number;
  completedTasks: number;
  skillPoints: number;
  mode: '1on1' | 'pod';
  members: PodAvatarSeat[];
  topLeaderboardPod?: { podName: string; totalPoints: number } | null;
  onSkillPointsChange?: (newTotal: number) => void;
}

const SHIRT_PALETTE = ['#F5C518', '#0EA5E9', '#10B981', '#8B5CF6', '#F43F5E', '#FB923C', '#14B8A6', '#6366F1'];

function createWallScreenTexture(title: string, bigValue: string, subline: string, accent: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#07142B';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = accent;
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

    ctx.fillStyle = accent;
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, canvas.width / 2, 62);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 84px sans-serif';
    ctx.fillText(bigValue, canvas.width / 2, 182);

    ctx.fillStyle = '#94A3B8';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(subline, canvas.width / 2, 250);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildHumanAvatarMesh(opts: {
  shirtHex: string;
  hairHex: string;
  isTutor?: boolean;
}) {
  const group = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xc68652, roughness: 0.72 });
  const hairMat = new THREE.MeshStandardMaterial({ color: opts.hairHex, roughness: 0.85 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: opts.shirtHex, roughness: 0.55 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.78 });

  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.26), shirtMat);
  torso.position.y = opts.isTutor ? 1.05 : 0.78;
  group.add(torso);

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 14), skinMat);
  head.position.y = opts.isTutor ? 1.52 : 1.24;
  group.add(head);

  // Hair cap
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.205, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hair.position.y = opts.isTutor ? 1.55 : 1.27;
  group.add(hair);

  // Left & Right arms (named so we animate hand-raising!)
  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.42, 0.13), shirtMat);
  leftArm.position.set(-0.31, opts.isTutor ? 1.05 : 0.78, 0);
  leftArm.name = 'leftArm';
  group.add(leftArm);

  const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.42, 0.13), shirtMat);
  rightArm.position.set(0.31, opts.isTutor ? 1.05 : 0.78, 0);
  rightArm.name = 'rightArm';
  group.add(rightArm);

  if (opts.isTutor) {
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.75, 0.16), pantsMat);
    legL.position.set(-0.12, 0.38, 0);
    const legR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.75, 0.16), pantsMat);
    legR.position.set(0.12, 0.38, 0);
    group.add(legL, legR);
  }

  return group;
}

export function PodClassroom3D({
  podId,
  podName,
  gradeLabel,
  studentUserId,
  studentName,
  progressPercent,
  pendingTasks,
  completedTasks,
  skillPoints,
  mode,
  members,
  topLeaderboardPod,
  onSkillPointsChange,
}: PodClassroom3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [viewDim, setViewDim] = useState<'3d' | '2d'>('3d');
  const [cameraAngle, setCameraAngle] = useState<'room' | 'above'>('room');
  const [overlayTab, setOverlayTab] = useState<'tasks' | 'roster'>('tasks');
  const [fullscreen, setFullscreen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [messages, setMessages] = useState<Array<{ id: string; sender: string; text: string }>>([
    {
      id: 'welcome-1',
      sender: 'AI Group Tutor',
      text: `Welcome to ${podName}! Ask a question or start a live group quiz anytime.`,
    },
  ]);

  const [handRaised, setHandRaised] = useState(false);
  const [activeEmote, setActiveEmote] = useState<string | null>(null);
  const [onlineUsers, setOnlineUsers] = useState<Record<string, PodAvatarSeat>>({});
  const [aiTutorTurn, setAiTutorTurn] = useState<{
    explanation: string;
    question: string;
    choices: string[];
    correctIndex: number;
  } | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [quizFeedback, setQuizFeedback] = useState<string | null>(null);

  const channelRef = useRef<ReturnType<ReturnType<typeof createClient>['channel']> | null>(null);
  const cameraAngleRef = useRef<'room' | 'above'>('room');
  const seatsRef = useRef<PodAvatarSeat[]>([]);

  useEffect(() => {
    cameraAngleRef.current = cameraAngle;
  }, [cameraAngle]);

  // Merge DB pod members + self + live Realtime Presence states
  const mergedSeats = useMemo<PodAvatarSeat[]>(() => {
    const baseList =
      mode === '1on1'
        ? [
            {
              userId: studentUserId,
              fullName: studentName.split(' ')[0] || 'You',
              isSelf: true,
              shirtColor: '#F5C518',
              hairColor: '#1E293B',
            },
          ]
        : [
            {
              userId: studentUserId,
              fullName: studentName.split(' ')[0] || 'You',
              isSelf: true,
              shirtColor: '#F5C518',
              hairColor: '#1E293B',
            },
            ...members
              .filter((m) => m.userId !== studentUserId)
              .slice(0, 7)
              .map((m, idx) => ({
                ...m,
                shirtColor: m.shirtColor || SHIRT_PALETTE[(idx + 1) % SHIRT_PALETTE.length],
              })),
          ];

    const enriched = baseList.map((seat) => {
      const live = onlineUsers[seat.userId];
      return {
        ...seat,
        handRaised: seat.isSelf ? handRaised : Boolean(live?.handRaised),
        emote: seat.isSelf ? activeEmote : live?.emote ?? null,
      };
    });
    seatsRef.current = enriched;
    return enriched;
  }, [mode, studentUserId, studentName, members, onlineUsers, handRaised, activeEmote]);

  const liveOnlineCount = Math.max(1, Object.keys(onlineUsers).length || 1);

  // Supabase Realtime Presence + Broadcast channel for live synced avatars & group tutor quiz
  useEffect(() => {
    if (!podId) return;
    const supabase = createClient();
    const roomChannel = supabase.channel(`edvoura-pod-room:${podId}`, {
      config: { presence: { key: studentUserId } },
    });

    roomChannel
      .on('presence', { event: 'sync' }, () => {
        const state = roomChannel.presenceState<PodAvatarSeat>();
        const flat: Record<string, PodAvatarSeat> = {};
        for (const key of Object.keys(state)) {
          const entry = state[key]?.[0];
          if (entry) {
            flat[key] = entry;
          }
        }
        setOnlineUsers(flat);
      })
      .on('broadcast', { event: 'chat' }, ({ payload }) => {
        if (!payload?.text) return;
        setMessages((prev) => [
          ...prev.slice(-24),
          {
            id: `${Date.now()}-${Math.random()}`,
            sender: String(payload.sender || 'Classmate'),
            text: String(payload.text),
          },
        ]);
      })
      .on('broadcast', { event: 'tutor_turn' }, ({ payload }) => {
        if (payload?.question) {
          setAiTutorTurn(payload);
          setQuizFeedback(null);
        }
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await roomChannel.track({
            userId: studentUserId,
            fullName: studentName.split(' ')[0] || 'You',
            handRaised,
            emote: activeEmote,
          });
        }
      });

    channelRef.current = roomChannel;

    return () => {
      void supabase.removeChannel(roomChannel);
      channelRef.current = null;
    };
  }, [podId, studentUserId, studentName]);

  // Sync presence updates when student raises hand or reacts
  useEffect(() => {
    if (!channelRef.current) return;
    void channelRef.current.track({
      userId: studentUserId,
      fullName: studentName.split(' ')[0] || 'You',
      handRaised,
      emote: activeEmote,
    });
  }, [handRaised, activeEmote, studentUserId, studentName]);

  // Vanilla Three.js Classroom + GLSL Lighting Shaders
  useEffect(() => {
    if (viewDim !== '3d') return;
    const container = containerRef.current;
    if (!container) return;

    let frameId = 0;
    let renderer: THREE.WebGLRenderer | null = null;
    const width = container.clientWidth || 720;
    const height = container.clientHeight || 420;

    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#091326');

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 80);
    camera.position.set(0, 4.6, 8.8);
    camera.lookAt(0, 1.3, -1.6);

    const ambient = new THREE.AmbientLight('#E2E8F0', 1.45);
    const keyLight = new THREE.DirectionalLight('#FFF7D6', 1.65);
    keyLight.position.set(4, 9, 6);
    const fillLight = new THREE.PointLight('#38BDF8', 1.2, 18);
    fillLight.position.set(-4, 3.5, 1);
    scene.add(ambient, keyLight, fillLight);

    // GLSL Ambient Carpet Aura Shader (lightweight WebGL floor trim glow)
    const shaderUniforms = {
      uTime: { value: 0 },
      uPrimary: { value: new THREE.Color('#1346B5') },
      uAccent: { value: new THREE.Color('#F5C518') },
    };

    const glslCarpetMat = new THREE.ShaderMaterial({
      uniforms: shaderUniforms,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uPrimary;
        uniform vec3 uAccent;
        varying vec2 vUv;
        void main() {
          float edge = smoothstep(0.42, 0.495, max(abs(vUv.x - 0.5), abs(vUv.y - 0.5)));
          float pulse = 0.55 + 0.45 * sin(uTime * 1.8 + vUv.x * 6.0);
          vec3 col = mix(uPrimary, uAccent, edge * 0.45 * pulse);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 12),
      new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.9 })
    );
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    const carpet = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.04, 6.8), glslCarpetMat);
    carpet.position.set(0, 0.02, 0.5);
    scene.add(carpet);

    // Front Classroom Wall & Window Towers
    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(15, 5.2, 0.3),
      new THREE.MeshStandardMaterial({ color: '#0F1B33', roughness: 0.78 })
    );
    backWall.position.set(0, 2.6, -3.5);
    scene.add(backWall);

    // Stage Podium
    const stage = new THREE.Mesh(
      new THREE.BoxGeometry(8.6, 0.25, 1.8),
      new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.6 })
    );
    stage.position.set(0, 0.12, -2.1);
    scene.add(stage);

    // 3 Classroom Screens
    const texNext = createWallScreenTexture(
      'NEXT STEP',
      String(pendingTasks),
      pendingTasks === 0 ? 'All tasks complete' : 'Tasks waiting',
      '#38BDF8'
    );
    const texProg = createWallScreenTexture(
      'POD PROGRESS',
      `${progressPercent}%`,
      `${completedTasks} Done`,
      '#F5C518'
    );
    const texSubmit = createWallScreenTexture(
      mode === '1on1' ? '1-ON-1 MODE' : 'SUBMIT',
      `${skillPoints}`,
      'Skill Points',
      '#10B981'
    );

    const screenSpecs = [
      { x: -2.8, w: 2.1, h: 1.3, tex: texNext },
      { x: 0, w: 2.7, h: 1.65, tex: texProg },
      { x: 2.8, w: 2.1, h: 1.3, tex: texSubmit },
    ];
    for (const s of screenSpecs) {
      const monitor = new THREE.Mesh(
        new THREE.PlaneGeometry(s.w, s.h),
        new THREE.MeshBasicMaterial({ map: s.tex })
      );
      monitor.position.set(s.x, 2.35, -3.32);
      scene.add(monitor);
    }

    // Tutor Avatar standing at stage front-left
    const tutorAvatar = buildHumanAvatarMesh({
      shirtHex: '#0A2463',
      hairHex: '#1E293B',
      isTutor: true,
    });
    tutorAvatar.position.set(-4.35, 0.05, 1.3);
    tutorAvatar.rotation.y = 0.65;
    scene.add(tutorAvatar);

    // AI Assistant Tutor standing on stage front-right
    const aiTutorAvatar = buildHumanAvatarMesh({
      shirtHex: '#10B981',
      hairHex: '#0F172A',
      isTutor: true,
    });
    aiTutorAvatar.position.set(4.35, 0.05, 1.3);
    aiTutorAvatar.rotation.y = -0.65;
    scene.add(aiTutorAvatar);

    // Desks + Seated Student Avatars
    const deskPositions = [
      { x: 0, z: 2.3 },
      { x: -2.6, z: 2.0 },
      { x: 2.6, z: 2.0 },
      { x: -1.35, z: 0.45 },
      { x: 1.35, z: 0.45 },
      { x: -3.2, z: 0.25 },
      { x: 3.2, z: 0.25 },
      { x: 0, z: -0.7 },
    ];

    const avatarEntries: Array<{ userId: string; group: THREE.Group; baseY: number }> = [];
    const deskMat = new THREE.MeshStandardMaterial({ color: '#9A5B2C', roughness: 0.65 });
    const laptopMat = new THREE.MeshStandardMaterial({ color: '#CBD5E1', metalness: 0.4, roughness: 0.3 });

    const currentSeats = seatsRef.current;
    currentSeats.forEach((seat, idx) => {
      const pos = deskPositions[idx % deskPositions.length];
      const deskGroup = new THREE.Group();
      deskGroup.position.set(pos.x, 0, pos.z);

      const tabletop = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 0.62), deskMat);
      tabletop.position.y = 0.68;
      deskGroup.add(tabletop);

      const leg1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.66, 0.5), deskMat);
      leg1.position.set(-0.48, 0.33, 0);
      const leg2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.66, 0.5), deskMat);
      leg2.position.set(0.48, 0.33, 0);
      deskGroup.add(leg1, leg2);

      const laptopBase = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.03, 0.26), laptopMat);
      laptopBase.position.set(0, 0.74, 0.05);
      const laptopLid = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.26, 0.03), laptopMat);
      laptopLid.position.set(0, 0.87, -0.07);
      laptopLid.rotation.x = 0.18;
      deskGroup.add(laptopBase, laptopLid);

      const studentMesh = buildHumanAvatarMesh({
        shirtHex: seat.shirtColor || SHIRT_PALETTE[idx % SHIRT_PALETTE.length],
        hairHex: seat.hairColor || '#1E293B',
      });
      studentMesh.position.set(0, 0, 0.35);
      studentMesh.rotation.y = Math.PI;
      deskGroup.add(studentMesh);
      scene.add(deskGroup);

      avatarEntries.push({
        userId: seat.userId,
        group: studentMesh,
        baseY: 0,
      });
    });

    const handleResize = () => {
      if (!container || !renderer) return;
      const w = container.clientWidth || 720;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    const clock = new THREE.Clock();
    const targetCamPos = new THREE.Vector3(0, 4.6, 8.8);
    const targetLook = new THREE.Vector3(0, 1.3, -1.6);

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();
      shaderUniforms.uTime.value = elapsed;

      if (cameraAngleRef.current === 'above') {
        targetCamPos.set(0, 10.5, 4.2);
        targetLook.set(0, 0.4, 0.4);
      } else {
        targetCamPos.set(0, 4.3, 8.6);
        targetLook.set(0, 1.35, -1.5);
      }
      camera.position.lerp(targetCamPos, 0.08);
      camera.lookAt(targetLook);

      // Gentle tutor animation
      tutorAvatar.position.y = 0.05 + Math.sin(elapsed * 2.1) * 0.03;
      aiTutorAvatar.position.y = 0.05 + Math.cos(elapsed * 2.1) * 0.03;

      // Synced student avatars & raised-hand pose
      const liveList = seatsRef.current;
      avatarEntries.forEach((entry, idx) => {
        const seatState = liveList.find((s) => s.userId === entry.userId);
        entry.group.position.y = entry.baseY + Math.sin(elapsed * 2 + idx) * 0.018;
        const rightArm = entry.group.getObjectByName('rightArm');
        if (rightArm) {
          const desiredZ = seatState?.handRaised ? -2.35 : 0;
          rightArm.rotation.z += (desiredZ - rightArm.rotation.z) * 0.16;
          rightArm.position.y = seatState?.handRaised ? 1.1 : 0.78;
        }
      });

      renderer?.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', handleResize);
      texNext.dispose();
      texProg.dispose();
      texSubmit.dispose();
      glslCarpetMat.dispose();
      renderer?.dispose();
    };
  }, [viewDim, mode, progressPercent, pendingTasks, completedTasks, skillPoints, mergedSeats.length]);

  const sendChatMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed) return;
    setChatInput('');

    setMessages((prev) => [
      ...prev.slice(-24),
      { id: `${Date.now()}`, sender: studentName.split(' ')[0] || 'You', text: trimmed },
    ]);

    if (channelRef.current) {
      await channelRef.current.send({
        type: 'broadcast',
        event: 'chat',
        payload: { sender: studentName.split(' ')[0] || 'Classmate', text: trimmed },
      });
    }
  };

  const askAiGroupTutor = async () => {
    setAiBusy(true);
    setQuizFeedback(null);
    try {
      const res = await fetch('/api/ai/group-tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          podId,
          podName,
          gradeLabel,
          topic: `${gradeLabel} Core Problem Solving`,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        explanation?: string;
        question?: string;
        choices?: string[];
        correctIndex?: number;
      };
      if (data.question && Array.isArray(data.choices)) {
        const turn = {
          explanation: data.explanation || 'Here is a synchronized group challenge for the whole pod!',
          question: data.question,
          choices: data.choices,
          correctIndex: Number(data.correctIndex ?? 0),
        };
        setAiTutorTurn(turn);
        speakGuidanceText(`${turn.explanation} Question: ${turn.question}`);
        if (channelRef.current) {
          await channelRef.current.send({
            type: 'broadcast',
            event: 'tutor_turn',
            payload: turn,
          });
        }
      }
    } finally {
      setAiBusy(false);
    }
  };

  const handleAnswerAiTurn = async (choiceIdx: number) => {
    if (!aiTutorTurn) return;
    if (choiceIdx === aiTutorTurn.correctIndex) {
      setQuizFeedback('Correct! +15 SP awarded to you & your Pod!');
      speakGuidanceText('Excellent answer! Fifteen skill points added to your Pod.');
      const res = await fetch('/api/student/pods', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deltaSp: 15 }),
      });
      const json = (await res.json().catch(() => ({}))) as { skillPoints?: number };
      if (typeof json.skillPoints === 'number') {
        onSkillPointsChange?.(json.skillPoints);
      }
    } else {
      setQuizFeedback('Close! Discuss with your podmates and try another option.');
    }
  };

  return (
    <div
      className={`rounded-2xl border-[3px] border-dark bg-white shadow-[6px_6px_0px_#060E1C] overflow-hidden flex flex-col ${
        fullscreen ? 'fixed inset-3 z-50 shadow-2xl' : ''
      }`}
    >
      {/* Webbo3 Classroom Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b-2 border-slate-100 bg-white">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-heading font-extrabold text-sm sm:text-base text-navy truncate">
                {mode === '1on1' ? '1-on-1 Focus Room' : podName}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                {mergedSeats.length} seats · {liveOnlineCount} online
              </span>
            </div>
            <p className="text-[11px] font-semibold text-slate-500 truncate">{gradeLabel}</p>
          </div>
        </div>

        {/* Right Controls: Progress % · [3D|2D] · AI Tutor · Full Room */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="hidden sm:flex items-center gap-2 mr-1">
            <div className="w-24 h-2 rounded-full bg-slate-200 overflow-hidden">
              <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${Math.max(8, progressPercent)}%` }} />
            </div>
            <span className="text-xs font-extrabold text-navy">{progressPercent}%</span>
          </div>

          <div className="inline-flex rounded-xl bg-slate-100 p-0.5 border border-slate-200">
            <button
              type="button"
              onClick={() => setViewDim('3d')}
              className={`px-2.5 py-1 rounded-lg text-xs font-extrabold ${
                viewDim === '3d' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600'
              }`}
            >
              3D
            </button>
            <button
              type="button"
              onClick={() => setViewDim('2d')}
              className={`px-2.5 py-1 rounded-lg text-xs font-extrabold ${
                viewDim === '2d' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600'
              }`}
            >
              2D
            </button>
          </div>

          <button
            type="button"
            onClick={() => void askAiGroupTutor()}
            disabled={aiBusy}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white px-3 py-1.5 text-xs font-extrabold transition-colors disabled:opacity-60"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {aiBusy ? 'Tutor Thinking...' : 'AI Group Lesson'}
          </button>

          <button
            type="button"
            onClick={() => setFullscreen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-navy text-white px-3 py-1.5 text-xs font-bold"
          >
            {fullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            {fullscreen ? 'Exit' : 'Full Room'}
          </button>
        </div>
      </div>

      {/* Main 3D / 2D Stage */}
      <div className={`relative w-full ${fullscreen ? 'flex-1 min-h-[420px]' : 'h-[360px] sm:h-[400px]'} bg-[#091326]`}>
        {viewDim === '3d' ? (
          <div ref={containerRef} className="w-full h-full" />
        ) : (
          /* Lightweight 2D Interactive Room View (non-WebGL & battery friendly) */
          <div className="w-full h-full bg-gradient-to-b from-[#0C1B36] to-[#081224] p-5 flex flex-col justify-between">
            <div className="grid grid-cols-3 gap-3 max-w-xl mx-auto w-full">
              <div className="rounded-lg border-2 border-sky-400 bg-navy/80 p-2 text-center">
                <div className="text-[10px] font-bold text-sky-300">NEXT STEP</div>
                <div className="text-lg font-black text-white">{pendingTasks}</div>
              </div>
              <div className="rounded-lg border-2 border-yellow bg-navy/80 p-2 text-center">
                <div className="text-[10px] font-bold text-yellow">PROGRESS</div>
                <div className="text-lg font-black text-white">{progressPercent}%</div>
              </div>
              <div className="rounded-lg border-2 border-emerald-400 bg-navy/80 p-2 text-center">
                <div className="text-[10px] font-bold text-emerald-300">SKILL POINTS</div>
                <div className="text-lg font-black text-white">{skillPoints}</div>
              </div>
            </div>

            <div className="rounded-2xl border-2 border-blue-500/70 bg-blue-950/60 p-4 max-w-2xl mx-auto w-full">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {mergedSeats.map((seat) => (
                  <div
                    key={seat.userId}
                    className={`rounded-xl border p-2.5 text-center ${
                      seat.isSelf
                        ? 'bg-sky-500/20 border-yellow text-white'
                        : 'bg-slate-900/70 border-slate-700 text-slate-200'
                    }`}
                  >
                    <div className="text-lg mb-0.5">
                      {seat.handRaised ? '✋ ' : ''}
                      {seat.emote || '🧑🏽‍🎓'}
                    </div>
                    <div className="text-xs font-extrabold truncate">
                      {seat.fullName} {seat.isSelf ? '(YOU)' : ''}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Left Hanging POD LEAGUE Banner (Webbo3 match) */}
        <div className="hidden sm:block absolute top-3 left-3 z-10 w-36 rounded-xl border-2 border-yellow/80 bg-[#0A1833]/95 p-2.5 text-center shadow-xl">
          <div className="text-[9px] font-black uppercase tracking-widest text-yellow mb-1 flex items-center justify-center gap-1">
            <Award className="w-3 h-3" /> POD LEAGUE
          </div>
          <div className="text-[10px] font-bold text-slate-300">
            {topLeaderboardPod ? topLeaderboardPod.podName : podName}
          </div>
          <div className="text-lg font-black text-white leading-tight mt-0.5">
            {topLeaderboardPod ? topLeaderboardPod.totalPoints : skillPoints}
            <span className="text-[10px] font-bold text-slate-400"> pts</span>
          </div>
          <div className="mt-1.5 rounded-md bg-blue-600/90 px-2 py-1 text-[10px] font-extrabold text-white">
            Your SP: {skillPoints}
          </div>
        </div>

        {/* Top Center Tasks / Who is here & Room / From above pills */}
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 flex flex-wrap items-center justify-center gap-2">
          <div className="inline-flex rounded-full bg-dark/80 border border-white/15 p-0.5 backdrop-blur-sm">
            <button
              type="button"
              onClick={() => setOverlayTab('tasks')}
              className={`px-3 py-1 rounded-full text-[11px] font-bold ${
                overlayTab === 'tasks' ? 'bg-blue-600 text-white' : 'text-white/75'
              }`}
            >
              Tasks
            </button>
            <button
              type="button"
              onClick={() => setOverlayTab('roster')}
              className={`px-3 py-1 rounded-full text-[11px] font-bold ${
                overlayTab === 'roster' ? 'bg-blue-600 text-white' : 'text-white/75'
              }`}
            >
              Who is here ({liveOnlineCount})
            </button>
          </div>

          {viewDim === '3d' && (
            <div className="inline-flex rounded-full bg-dark/80 border border-white/15 p-0.5">
              <button
                type="button"
                onClick={() => setCameraAngle('room')}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                  cameraAngle === 'room' ? 'bg-yellow text-navy' : 'text-white/75'
                }`}
              >
                Room
              </button>
              <button
                type="button"
                onClick={() => setCameraAngle('above')}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                  cameraAngle === 'above' ? 'bg-yellow text-navy' : 'text-white/75'
                }`}
              >
                From above
              </button>
            </div>
          )}
        </div>

        {/* Dynamic Sub-HUD strip below top pills */}
        <div className="absolute top-12 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2 pointer-events-none">
          {overlayTab === 'tasks' ? (
            <>
              <span className="rounded-full bg-dark/85 border border-emerald-400/50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                ✓ {completedTasks} Done
              </span>
              <span className="rounded-full bg-dark/85 border border-slate-500/50 px-2.5 py-0.5 text-[10px] font-bold text-slate-200">
                {pendingTasks} Waiting
              </span>
            </>
          ) : (
            <span className="rounded-full bg-dark/85 border border-yellow/50 px-3 py-0.5 text-[10px] font-bold text-yellow">
              {mergedSeats.map((s) => `${s.fullName}${s.handRaised ? ' ✋' : ''}`).join(' · ')}
            </span>
          )}
        </div>

        {/* Bottom-Left Hand Raise + Quick Emotes + Learner Status Badge */}
        <div className="absolute bottom-3 left-3 z-10 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setHandRaised((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-extrabold border transition-all ${
              handRaised
                ? 'bg-yellow text-navy border-dark shadow'
                : 'bg-dark/85 text-white border-white/20 hover:bg-dark'
            }`}
          >
            <Hand className="w-3.5 h-3.5" /> {handRaised ? 'Hand Raised' : 'Raise Hand'}
          </button>

          {(['👏', '💡', '🔥'] as const).map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => {
                setActiveEmote(emoji);
                setTimeout(() => setActiveEmote(null), 3500);
              }}
              className="w-8 h-8 rounded-full bg-dark/85 hover:bg-dark border border-white/20 text-sm flex items-center justify-center"
              title="Send classroom reaction"
            >
              {emoji}
            </button>
          ))}
        </div>

        {/* Bottom-Right Live Class Chat Pill */}
        <div className="absolute bottom-3 right-3 z-20 flex flex-col items-end">
          {chatOpen && (
            <div className="mb-2 w-72 rounded-2xl border-2 border-dark bg-white shadow-2xl overflow-hidden">
              <div className="bg-navy px-3 py-2 flex items-center justify-between text-white">
                <span className="text-xs font-extrabold flex items-center gap-1.5">
                  <Smile className="w-3.5 h-3.5 text-yellow" /> Pod Room Chat
                </span>
                <button type="button" onClick={() => setChatOpen(false)} className="text-xs text-white/70 hover:text-white">
                  Close
                </button>
              </div>
              <div className="h-40 overflow-y-auto p-2.5 space-y-2 bg-slate-50">
                {messages.map((msg) => (
                  <div key={msg.id} className="rounded-lg bg-white border border-slate-200 px-2.5 py-1.5 text-xs">
                    <span className="font-extrabold text-navy">{msg.sender}: </span>
                    <span className="text-slate-700">{msg.text}</span>
                  </div>
                ))}
              </div>
              <form onSubmit={sendChatMessage} className="p-2 border-t border-slate-200 flex gap-1.5">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Say hi to your pod..."
                  className="flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:outline-none focus:border-navy"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-navy text-yellow px-2.5 py-1.5 flex items-center justify-center"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          )}

          <button
            type="button"
            onClick={() => setChatOpen((v) => !v)}
            className="inline-flex items-center gap-2 rounded-2xl bg-[#0B162C]/95 hover:bg-navy border-2 border-blue-400/50 px-3.5 py-2 text-white shadow-xl"
          >
            <MessageSquare className="w-4 h-4 text-sky-400" />
            <div className="text-left leading-tight">
              <div className="text-xs font-extrabold">Class chat</div>
              <div className="text-[10px] text-slate-300">{liveOnlineCount} in room</div>
            </div>
          </button>
        </div>
      </div>

      {/* Synchronized AI Group Tutor Interactive Prompt Strip */}
      {aiTutorTurn && (
        <div className="border-t-2 border-emerald-200 bg-emerald-50/90 p-4 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 text-white px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider">
                <Sparkles className="w-3 h-3" /> Synchronized AI Group Tutor
              </span>
              <p className="text-xs text-emerald-950 font-semibold mt-1">{aiTutorTurn.explanation}</p>
              <p className="text-sm font-black text-navy mt-1">{aiTutorTurn.question}</p>
            </div>
            <button
              type="button"
              onClick={() => speakGuidanceText(`${aiTutorTurn.explanation}. ${aiTutorTurn.question}`)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-navy text-yellow text-xs font-bold"
            >
              <Volume2 className="w-3.5 h-3.5" /> Speak
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {aiTutorTurn.choices.map((choice, idx) => (
              <button
                key={choice}
                type="button"
                onClick={() => void handleAnswerAiTurn(idx)}
                className="rounded-xl border-2 border-emerald-300 bg-white hover:bg-emerald-100 px-3 py-2 text-xs font-extrabold text-navy text-left transition-colors"
              >
                {choice}
              </button>
            ))}
          </div>

          {quizFeedback && (
            <p className="text-xs font-extrabold text-emerald-900 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" /> {quizFeedback}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
