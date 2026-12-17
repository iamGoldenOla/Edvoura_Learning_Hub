'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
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
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import { speakGuidanceText } from '@/lib/voice/speak';
import { EDVOURA_AVATARS, TUTOR_EDINA_AVATAR, getDefaultAvatar } from '@/lib/avatars';

export interface PodAvatarSeat {
  userId: string;
  fullName: string;
  isSelf?: boolean;
  shirtColor?: string;
  hairColor?: string;
  portraitSrc?: string;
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
  studentAvatarSrc?: string;
  progressPercent: number;
  pendingTasks: number;
  completedTasks: number;
  skillPoints: number;
  mode: '1on1' | 'pod';
  members: PodAvatarSeat[];
  topLeaderboardPod?: { podName: string; totalPoints: number } | null;
  onSkillPointsChange?: (newTotal: number) => void;
  readOnly?: boolean;
}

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
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, canvas.width / 2, 58);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 84px sans-serif';
    ctx.fillText(bigValue, canvas.width / 2, 182);

    ctx.fillStyle = '#94A3B8';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(subline, canvas.width / 2, 252);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSkylineGlassTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#071024');
    grad.addColorStop(1, '#13264D');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Architectural window grid bars + warm lighted city towers
    for (let b = 0; b < 7; b++) {
      const bx = 18 + b * 70;
      const bh = 110 + ((b * 37) % 110);
      ctx.fillStyle = '#0B1830';
      ctx.fillRect(bx, 256 - bh, 52, bh);
      for (let wy = 256 - bh + 10; wy < 246; wy += 16) {
        for (let wx = bx + 6; wx < bx + 44; wx += 14) {
          if ((wx + wy + b) % 3 !== 0) {
            ctx.fillStyle = (wx + wy) % 2 === 0 ? 'rgba(253, 224, 71, 0.85)' : 'rgba(186, 230, 253, 0.72)';
            ctx.fillRect(wx, wy, 8, 8);
          }
        }
      }
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 4;
    for (let x = 0; x <= 512; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 256);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCarpetFloorTexture(labelText: string) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 640;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 640);
    grad.addColorStop(0, '#103D9E');
    grad.addColorStop(1, '#164EC7');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 640);

    ctx.strokeStyle = 'rgba(147, 197, 253, 0.45)';
    ctx.lineWidth = 10;
    ctx.strokeRect(24, 24, 976, 592);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.font = '900 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(labelText.toUpperCase().slice(0, 26), 512, 566);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createNeonMarqueeTexture(text: string) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 96;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#071126';
    ctx.fillRect(0, 0, 1024, 96);
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, 1008, 80);
    ctx.fillStyle = '#93C5FD';
    ctx.font = '900 38px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 512, 48);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSeatSprite(opts: {
  name: string;
  isSelf?: boolean;
  isTutor?: boolean;
  handRaised?: boolean;
  emote?: string | null;
  portraitSrc: string;
}) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 172;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  const paint = (img?: HTMLImageElement) => {
    if (!ctx) return;
    ctx.clearRect(0, 0, 256, 172);

    // Circular Avatar Medallion on top
    const cx = 128;
    const cy = 54;
    const r = 42;

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
    ctx.fillStyle = opts.isTutor ? '#F5C518' : opts.isSelf ? '#38BDF8' : '#E2E8F0';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, cx - r, cy - r, r * 2, r * 2);
    } else {
      ctx.fillStyle = '#1E3A8A';
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
    ctx.restore();

    // Hand raised or emote badge top-right of portrait
    const statusIcon = opts.handRaised ? '✋' : opts.emote || '';
    if (statusIcon) {
      ctx.beginPath();
      ctx.arc(166, 22, 18, 0, Math.PI * 2);
      ctx.fillStyle = '#F5C518';
      ctx.fill();
      ctx.font = '20px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(statusIcon, 166, 23);
    }

    // Bottom pill nameplate
    ctx.fillStyle = opts.isSelf ? '#0284C7' : opts.isTutor ? '#0F172A' : 'rgba(15, 23, 42, 0.9)';
    ctx.beginPath();
    ctx.roundRect(22, 108, 212, 48, 14);
    ctx.fill();
    ctx.strokeStyle = opts.isTutor || opts.isSelf ? '#F5C518' : 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      `${opts.name.slice(0, 12)}${opts.isSelf ? ' · YOU' : ''}`,
      128,
      131
    );

    ctx.fillStyle = opts.isTutor ? '#F5C518' : '#34D399';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(
      opts.isTutor ? 'FACULTY TUTOR' : opts.handRaised ? 'HAND RAISED' : '● ONLINE',
      128,
      149
    );

    tex.needsUpdate = true;
  };

  paint();
  if (typeof window !== 'undefined' && opts.portraitSrc) {
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => paint(img);
    img.src = opts.portraitSrc;
  }

  const spriteMat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(spriteMat);
  sprite.scale.set(1.65, 1.12, 1);
  return { sprite, tex, spriteMat };
}

function buildHumanAvatarMesh(opts: {
  shirtHex: string;
  hairHex: string;
  isTutor?: boolean;
}) {
  const group = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: '#9C623E', roughness: 0.55 });
  const hairMat = new THREE.MeshStandardMaterial({ color: opts.hairHex, roughness: 0.8 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: opts.shirtHex, roughness: 0.42 });
  const collarMat = new THREE.MeshStandardMaterial({ color: '#F5C518', roughness: 0.4 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.72 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.4 });
  const outlineMat = new THREE.LineBasicMaterial({ color: '#060E1C', transparent: true, opacity: 0.65 });

  const addOutlined = (geo: THREE.BufferGeometry, mat: THREE.Material, pos: [number, number, number], rot?: [number, number, number]) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...pos);
    if (rot) mesh.rotation.set(...rot);
    const edges = new THREE.EdgesGeometry(geo);
    mesh.add(new THREE.LineSegments(edges, outlineMat));
    group.add(mesh);
    return mesh;
  };

  const baseY = opts.isTutor ? 0.76 : 0.46;

  // Tailored Varsity / Blazer Torso + Neo-Brutalist Collar Trim
  addOutlined(new THREE.BoxGeometry(0.52, 0.56, 0.3), shirtMat, [0, baseY + 0.28, 0]);
  addOutlined(new THREE.BoxGeometry(0.28, 0.12, 0.32), collarMat, [0, baseY + 0.53, 0.01]);

  // Neck + Sculpted Head + Hair Crown
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.1, 12), skinMat);
  neck.position.set(0, baseY + 0.6, 0);
  group.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.205, 22, 18), skinMat);
  head.position.set(0, baseY + 0.79, 0);
  group.add(head);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.6),
    hairMat
  );
  hair.position.set(0, baseY + 0.82, -0.01);
  group.add(hair);

  // Articulated Upper + Forearms with Cuffs & Hands
  const armGeo = new THREE.BoxGeometry(0.14, 0.44, 0.14);
  const leftArm = new THREE.Mesh(armGeo, shirtMat);
  leftArm.position.set(-0.34, baseY + 0.28, 0);
  leftArm.rotation.z = 0.08;
  leftArm.name = 'leftArm';
  const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), skinMat);
  leftHand.position.set(0, -0.25, 0);
  leftArm.add(leftHand);
  group.add(leftArm);

  const rightArm = new THREE.Mesh(armGeo, shirtMat);
  rightArm.position.set(0.34, baseY + 0.28, 0);
  rightArm.rotation.z = -0.08;
  rightArm.name = 'rightArm';
  const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), skinMat);
  rightHand.position.set(0, -0.25, 0);
  rightArm.add(rightHand);
  group.add(rightArm);

  if (opts.isTutor) {
    // Trousers + Crisp Sneakers on Podium
    addOutlined(new THREE.BoxGeometry(0.17, 0.68, 0.18), pantsMat, [-0.13, 0.4, 0]);
    addOutlined(new THREE.BoxGeometry(0.17, 0.68, 0.18), pantsMat, [0.13, 0.4, 0]);
    addOutlined(new THREE.BoxGeometry(0.18, 0.1, 0.26), shoeMat, [-0.13, 0.05, 0.03]);
    addOutlined(new THREE.BoxGeometry(0.18, 0.1, 0.26), shoeMat, [0.13, 0.05, 0.03]);
  } else {
    // Seated Legs
    addOutlined(new THREE.BoxGeometry(0.16, 0.42, 0.18), pantsMat, [-0.12, 0.24, -0.06]);
    addOutlined(new THREE.BoxGeometry(0.16, 0.42, 0.18), pantsMat, [0.12, 0.24, -0.06]);
  }

  return group;
}

export function PodClassroom3D({
  podId,
  podName,
  gradeLabel,
  studentUserId,
  studentName,
  studentAvatarSrc,
  progressPercent,
  pendingTasks,
  completedTasks,
  skillPoints,
  mode,
  members,
  topLeaderboardPod,
  onSkillPointsChange,
  readOnly = false,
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
      sender: 'Tutor Edina (AI)',
      text: `Welcome to ${podName}! ${
        readOnly
          ? 'Guardian Preview Mode is active — read-only view.'
          : 'Ask a question or launch an interactive group quiz anytime.'
      }`,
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

  const displayFirstName = (() => {
    const parts = studentName.trim().split(/\s+/).filter(Boolean);
    if (parts.length > 1) return parts[parts.length - 1];
    return parts[0] || 'You';
  })();

  const selfPortrait = studentAvatarSrc || getDefaultAvatar('student', studentName).src;

  // Merge DB pod members + self + live Realtime Presence states with real 11-avatar portraits
  const mergedSeats = useMemo<PodAvatarSeat[]>(() => {
    const selfSeat: PodAvatarSeat = {
      userId: studentUserId,
      fullName: displayFirstName,
      isSelf: true,
      shirtColor: '#F5C518',
      hairColor: '#1E293B',
      portraitSrc: selfPortrait,
    };

    const peerPool =
      mode === '1on1'
        ? []
        : members
            .filter((m) => m.userId !== studentUserId)
            .slice(0, 7)
            .map((m, idx) => {
              const av = EDVOURA_AVATARS[(idx + 1) % EDVOURA_AVATARS.length];
              return {
                ...m,
                shirtColor: m.shirtColor || av.shirtColor,
                hairColor: m.hairColor || av.hairColor,
                portraitSrc: m.portraitSrc || av.src,
              };
            });

    const enriched = [selfSeat, ...peerPool].map((seat) => {
      const live = onlineUsers[seat.userId];
      return {
        ...seat,
        handRaised: seat.isSelf ? handRaised : Boolean(live?.handRaised),
        emote: seat.isSelf ? activeEmote : live?.emote ?? null,
      };
    });
    seatsRef.current = enriched;
    return enriched;
  }, [mode, studentUserId, studentName, selfPortrait, members, onlineUsers, handRaised, activeEmote]);

  const liveOnlineCount = Math.max(1, Object.keys(onlineUsers).length || 1);

  // Supabase Realtime Presence + Broadcast channel for synced avatars & group tutor quiz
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
          if (entry) flat[key] = entry;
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
        if (status === 'SUBSCRIBED' && !readOnly) {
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
  }, [podId, studentUserId, studentName, readOnly]);

  useEffect(() => {
    if (!channelRef.current || readOnly) return;
    void channelRef.current.track({
      userId: studentUserId,
      fullName: studentName.split(' ')[0] || 'You',
      handRaised,
      emote: activeEmote,
    });
  }, [handRaised, activeEmote, studentUserId, studentName, readOnly]);

  // Vanilla Three.js Studio Classroom (Webbo3 3D Studio Layout + GLSL Aura + Portrait Sprites)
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
    scene.background = new THREE.Color('#071022');

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 80);
    camera.position.set(0, 5.1, 9.8);
    camera.lookAt(0, 1.35, -1.35);

    const ambient = new THREE.AmbientLight('#E2E8F0', 1.55);
    const keyLight = new THREE.DirectionalLight('#FFF7D6', 1.6);
    keyLight.position.set(4, 9, 6);
    const blueFill = new THREE.PointLight('#38BDF8', 1.25, 18);
    blueFill.position.set(0, 4.4, -2.5);
    scene.add(ambient, keyLight, blueFill);

    // GLSL Neon Floor Ring Aura Shader
    const ringUniforms = {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color('#34D399') },
    };
    const haloMat = new THREE.ShaderMaterial({
      uniforms: ringUniforms,
      transparent: true,
      vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColor;
        varying vec2 vUv;
        void main(){
          float d = length(vUv - 0.5) * 2.0;
          float ring = smoothstep(0.62, 0.72, d) * (1.0 - smoothstep(0.84, 0.96, d));
          float pulse = 0.65 + 0.35 * sin(uTime * 3.0);
          gl_FragColor = vec4(uColor, ring * 0.9 * pulse);
        }
      `,
    });

    // Wood/Dark Slate Perimeter Floor
    const outerFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(17, 13),
      new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.88 })
    );
    outerFloor.rotation.x = -Math.PI / 2;
    scene.add(outerFloor);

    // Royal-Blue Printed Pod Carpet ("EDVOURA POD")
    const carpetTex = createCarpetFloorTexture(mode === '1on1' ? '1-ON-1 STUDIO' : podName);
    const carpet = new THREE.Mesh(
      new THREE.PlaneGeometry(11.4, 7.2),
      new THREE.MeshBasicMaterial({ map: carpetTex })
    );
    carpet.rotation.x = -Math.PI / 2;
    carpet.position.set(0, 0.02, 0.7);
    scene.add(carpet);

    // Architectural Warm Timber Accent Wall & Golden Neo-Brutalist Frame Trim
    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(16.6, 5.6, 0.35),
      new THREE.MeshStandardMaterial({ color: '#0C1830', roughness: 0.72 })
    );
    backWall.position.set(0, 2.8, -3.7);
    scene.add(backWall);

    // Warm Vertical Architectural Timber Slats on Left & Right of Wall Screens
    const woodSlatMat = new THREE.MeshStandardMaterial({ color: '#78350F', roughness: 0.68 });
    for (const side of [-1, 1]) {
      for (let s = 0; s < 5; s++) {
        const slat = new THREE.Mesh(new THREE.BoxGeometry(0.14, 4.4, 0.08), woodSlatMat);
        slat.position.set(side * (4.6 + s * 0.34), 2.3, -3.49);
        scene.add(slat);
      }
    }

    // Overhead Neo-Brutalist Studio Gantry Light Truss
    const gantry = new THREE.Mesh(
      new THREE.BoxGeometry(12.2, 0.18, 0.25),
      new THREE.MeshStandardMaterial({ color: '#060E1C', metalness: 0.4, roughness: 0.4 })
    );
    gantry.position.set(0, 5.05, -0.8);
    scene.add(gantry);
    for (const lx of [-4, 0, 4]) {
      const lampBar = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.07, 0.18),
        new THREE.MeshBasicMaterial({ color: '#FEF08A' })
      );
      lampBar.position.set(lx, 4.94, -0.8);
      scene.add(lampBar);
    }

    // Left & Right 3D Classroom Library Bookshelves
    const shelfWood = new THREE.MeshStandardMaterial({ color: '#92400E', roughness: 0.7 });
    const bookColors = ['#F5C518', '#EF4444', '#10B981', '#38BDF8', '#A855F7'];
    for (const bx of [-5.5, 5.5]) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.2, 0.48), shelfWood);
      frame.position.set(bx, 1.1, -3.15);
      scene.add(frame);
      for (let r = 0; r < 3; r++) {
        for (let b = 0; b < 5; b++) {
          const book = new THREE.Mesh(
            new THREE.BoxGeometry(0.14, 0.36, 0.32),
            new THREE.MeshStandardMaterial({ color: bookColors[(r + b) % bookColors.length], roughness: 0.5 })
          );
          book.position.set(bx - 0.34 + b * 0.17, 0.45 + r * 0.65, -2.92);
          scene.add(book);
        }
      }
    }

    const skylineTex = createSkylineGlassTexture();
    const skylineMat = new THREE.MeshBasicMaterial({ map: skylineTex });
    const leftWindow = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 5.2), skylineMat);
    leftWindow.position.set(-6.4, 2.6, 0.6);
    leftWindow.rotation.y = Math.PI / 2;
    const rightWindow = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 5.2), skylineMat);
    rightWindow.position.set(6.4, 2.6, 0.6);
    rightWindow.rotation.y = -Math.PI / 2;
    scene.add(leftWindow, rightWindow);

    // Top Neon Ceiling Marquee Banner + Twin Indoor Stage Plants
    const marqueeTex = createNeonMarqueeTexture('BUILD · LEARN · COLLABORATE · GROW');
    const marqueeMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(9.6, 0.65),
      new THREE.MeshBasicMaterial({ map: marqueeTex })
    );
    marqueeMesh.position.set(0, 4.58, -3.48);
    scene.add(marqueeMesh);

    const planterMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.7 });
    const foliageMat = new THREE.MeshStandardMaterial({ color: '#16A34A', roughness: 0.75 });
    for (const px of [-4.75, 4.75]) {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.25, 0.55, 12), planterMat);
      pot.position.set(px, 0.28, -2.9);
      const leaves = new THREE.Mesh(new THREE.DodecahedronGeometry(0.48, 0), foliageMat);
      leaves.position.set(px, 0.82, -2.9);
      scene.add(pot, leaves);
    }

    // Elevated Front Stage Podium
    const stage = new THREE.Mesh(
      new THREE.BoxGeometry(9.2, 0.28, 2.1),
      new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.58 })
    );
    stage.position.set(0, 0.14, -2.35);
    scene.add(stage);

    // 3 Back Wall Display Monitors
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
      { x: -3.0, w: 2.25, h: 1.4, tex: texNext },
      { x: 0, w: 2.9, h: 1.78, tex: texProg },
      { x: 3.0, w: 2.25, h: 1.4, tex: texSubmit },
    ];
    for (const s of screenSpecs) {
      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(s.w + 0.14, s.h + 0.14, 0.1),
        new THREE.MeshStandardMaterial({ color: '#020617' })
      );
      frame.position.set(s.x, 2.55, -3.5);
      const monitor = new THREE.Mesh(
        new THREE.PlaneGeometry(s.w, s.h),
        new THREE.MeshBasicMaterial({ map: s.tex })
      );
      monitor.position.set(s.x, 2.55, -3.44);
      scene.add(frame, monitor);
    }

    const disposableSprites: Array<{ tex: THREE.Texture; mat: THREE.SpriteMaterial }> = [];

    // Standing Tutor Edina (Stage Front Left) & AI Mentor (Stage Front Right) on Raised Podiums
    const podiumMat = new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.5 });
    const podiumTrimMat = new THREE.MeshBasicMaterial({ color: '#F5C518' });
    for (const px of [-4.65, 4.65]) {
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.78, 0.12, 20), podiumMat);
      pad.position.set(px, 0.06, 1.35);
      const trim = new THREE.Mesh(new THREE.RingGeometry(0.68, 0.75, 24), podiumTrimMat);
      trim.rotation.x = -Math.PI / 2;
      trim.position.set(px, 0.125, 1.35);
      scene.add(pad, trim);
    }

    const tutorAvatar = buildHumanAvatarMesh({
      shirtHex: TUTOR_EDINA_AVATAR.shirtColor,
      hairHex: TUTOR_EDINA_AVATAR.hairColor,
      isTutor: true,
    });
    tutorAvatar.position.set(-4.65, 0.12, 1.35);
    tutorAvatar.rotation.y = 0.65;
    scene.add(tutorAvatar);
    const edinaBadge = createSeatSprite({
      name: 'Tutor Edina',
      isTutor: true,
      portraitSrc: TUTOR_EDINA_AVATAR.src,
    });
    edinaBadge.sprite.position.set(-4.65, 2.48, 1.35);
    scene.add(edinaBadge.sprite);
    disposableSprites.push({ tex: edinaBadge.tex, mat: edinaBadge.spriteMat });

    const aiMentor = EDVOURA_AVATARS[5];
    const aiTutorAvatar = buildHumanAvatarMesh({
      shirtHex: aiMentor.shirtColor,
      hairHex: aiMentor.hairColor,
      isTutor: true,
    });
    aiTutorAvatar.position.set(4.65, 0.12, 1.35);
    aiTutorAvatar.rotation.y = -0.65;
    scene.add(aiTutorAvatar);
    const aiBadge = createSeatSprite({
      name: 'AI Tutor',
      isTutor: true,
      portraitSrc: aiMentor.src,
    });
    aiBadge.sprite.position.set(4.65, 2.48, 1.35);
    scene.add(aiBadge.sprite);
    disposableSprites.push({ tex: aiBadge.tex, mat: aiBadge.spriteMat });

    // Desks + Seated Student Avatars + Floating Portrait Medallion Sprites
    const deskPositions = [
      { x: 0, z: 2.35 },
      { x: -2.65, z: 2.1 },
      { x: 2.65, z: 2.1 },
      { x: -1.45, z: 0.45 },
      { x: 1.45, z: 0.45 },
      { x: -3.25, z: 0.25 },
      { x: 3.25, z: 0.25 },
      { x: 0, z: -0.7 },
    ];

    const avatarEntries: Array<{ userId: string; group: THREE.Group; baseY: number }> = [];
    const deskMat = new THREE.MeshStandardMaterial({ color: '#9A5B2C', roughness: 0.62 });
    const chairMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.72 });
    const laptopMat = new THREE.MeshStandardMaterial({ color: '#E2E8F0', metalness: 0.35, roughness: 0.32 });

    const currentSeats = seatsRef.current;
    currentSeats.forEach((seat, idx) => {
      const pos = deskPositions[idx % deskPositions.length];
      const deskGroup = new THREE.Group();
      deskGroup.position.set(pos.x, 0, pos.z);

      // Green illuminated selection ring under Self desk!
      if (seat.isSelf) {
        const ringMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.1), haloMat);
        ringMesh.rotation.x = -Math.PI / 2;
        ringMesh.position.set(0, 0.03, 0.12);
        deskGroup.add(ringMesh);
      }

      const tabletop = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.08, 0.64), deskMat);
      tabletop.position.y = 0.7;
      deskGroup.add(tabletop);

      const leg1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.68, 0.52), deskMat);
      leg1.position.set(-0.5, 0.34, 0);
      const leg2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.68, 0.52), deskMat);
      leg2.position.set(0.5, 0.34, 0);
      deskGroup.add(leg1, leg2);

      // Laptop on desk
      const laptopBase = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.03, 0.26), laptopMat);
      laptopBase.position.set(0, 0.76, 0.06);
      const laptopLid = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.26, 0.03), laptopMat);
      laptopLid.position.set(0, 0.89, -0.06);
      laptopLid.rotation.x = 0.2;
      deskGroup.add(laptopBase, laptopLid);

      // Seat chair behind student
      const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.48, 0.08), chairMat);
      chairBack.position.set(0, 0.75, 0.58);
      deskGroup.add(chairBack);

      const studentMesh = buildHumanAvatarMesh({
        shirtHex: seat.shirtColor || '#38BDF8',
        hairHex: seat.hairColor || '#1E293B',
      });
      studentMesh.position.set(0, 0, 0.34);
      studentMesh.rotation.y = Math.PI;
      deskGroup.add(studentMesh);

      // Crisp floating portrait medallion + name badge right above student head
      const seatSprite = createSeatSprite({
        name: seat.fullName,
        isSelf: seat.isSelf,
        handRaised: seat.handRaised,
        emote: seat.emote,
        portraitSrc: seat.portraitSrc || selfPortrait,
      });
      seatSprite.sprite.position.set(0, 2.08, 0.34);
      deskGroup.add(seatSprite.sprite);
      disposableSprites.push({ tex: seatSprite.tex, mat: seatSprite.spriteMat });

      scene.add(deskGroup);
      avatarEntries.push({ userId: seat.userId, group: studentMesh, baseY: 0 });
    });

    // Architectural Empty Desk Stations (honest physical seats — no fake students)
    for (let emptyIdx = currentSeats.length; emptyIdx < Math.min(deskPositions.length, 5); emptyIdx++) {
      const pos = deskPositions[emptyIdx];
      const emptyDesk = new THREE.Group();
      emptyDesk.position.set(pos.x, 0, pos.z);
      const tabletop = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.07, 0.58), deskMat);
      tabletop.position.y = 0.68;
      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.66, 0.48), chairMat);
      legL.position.set(-0.48, 0.33, 0);
      const legR = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.66, 0.48), chairMat);
      legR.position.set(0.48, 0.33, 0);
      const closedLaptop = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.025, 0.24), laptopMat);
      closedLaptop.position.set(0, 0.73, 0);
      const chair = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.07), chairMat);
      chair.position.set(0, 0.7, 0.54);
      emptyDesk.add(tabletop, legL, legR, closedLaptop, chair);
      scene.add(emptyDesk);
    }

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
    const targetCamPos = new THREE.Vector3(0, 5.1, 9.8);
    const targetLook = new THREE.Vector3(0, 1.35, -1.35);

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();
      ringUniforms.uTime.value = elapsed;

      if (cameraAngleRef.current === 'above') {
        targetCamPos.set(0, 10.8, 4.4);
        targetLook.set(0, 0.5, 0.4);
      } else {
        targetCamPos.set(0, 5.1, 9.8);
        targetLook.set(0, 1.35, -1.35);
      }
      camera.position.lerp(targetCamPos, 0.08);
      camera.lookAt(targetLook);

      tutorAvatar.position.y = 0.05 + Math.sin(elapsed * 2.1) * 0.03;
      aiTutorAvatar.position.y = 0.05 + Math.cos(elapsed * 2.1) * 0.03;

      const liveList = seatsRef.current;
      avatarEntries.forEach((entry, idx) => {
        const seatState = liveList.find((s) => s.userId === entry.userId);
        entry.group.position.y = entry.baseY + Math.sin(elapsed * 2 + idx) * 0.018;
        const rightArm = entry.group.getObjectByName('rightArm');
        if (rightArm) {
          const desiredZ = seatState?.handRaised ? -2.35 : 0;
          rightArm.rotation.z += (desiredZ - rightArm.rotation.z) * 0.16;
          rightArm.position.y = seatState?.handRaised ? 1.12 : 0.8;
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
      skylineTex.dispose();
      carpetTex.dispose();
      marqueeTex.dispose();
      haloMat.dispose();
      disposableSprites.forEach((d) => {
        d.tex.dispose();
        d.mat.dispose();
      });
      renderer?.dispose();
    };
  }, [
    viewDim,
    mode,
    podName,
    progressPercent,
    pendingTasks,
    completedTasks,
    skillPoints,
    selfPortrait,
    mergedSeats.length,
    handRaised,
    activeEmote,
  ]);

  const sendChatMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly) return;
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
    if (readOnly) return;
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
    if (!aiTutorTurn || readOnly) return;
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
                {mergedSeats.length} {mergedSeats.length === 1 ? 'seat' : 'seats'} · {liveOnlineCount} online
              </span>
            </div>
            <p className="text-[11px] font-semibold text-slate-500 truncate">{gradeLabel}</p>
          </div>
        </div>

        {/* Right Controls: Progress % · [3D|2D] · Assembly/Pod · Full Room */}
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

          {readOnly ? (
            <span className="inline-flex items-center gap-1 rounded-xl bg-amber-100 border border-amber-300 text-amber-950 px-3 py-1.5 text-xs font-extrabold">
              <ShieldCheck className="w-3.5 h-3.5" /> View Only
            </span>
          ) : (
            <button
              type="button"
              onClick={() => void askAiGroupTutor()}
              disabled={aiBusy}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white px-3 py-1.5 text-xs font-extrabold transition-colors disabled:opacity-60"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {aiBusy ? 'Tutor Thinking...' : 'AI Group Lesson'}
            </button>
          )}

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
      <div className={`relative w-full ${fullscreen ? 'flex-1 min-h-[440px]' : 'h-[400px] sm:h-[465px]'} bg-[#071022]`}>
        {viewDim === '3d' ? (
          <div ref={containerRef} className="w-full h-full" />
        ) : (
          /* Crisp 2D Classroom View using ALL selected Real Portrait Avatars */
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
                    className={`rounded-xl border p-2.5 flex flex-col items-center text-center ${
                      seat.isSelf
                        ? 'bg-sky-500/20 border-yellow text-white'
                        : 'bg-slate-900/70 border-slate-700 text-slate-200'
                    }`}
                  >
                    <div className="relative w-12 h-12 rounded-full overflow-hidden border-2 border-yellow mb-1.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={seat.portraitSrc || selfPortrait}
                        alt={seat.fullName}
                        className="w-full h-full object-cover object-top"
                      />
                    </div>
                    <div className="text-xs font-extrabold truncate max-w-full">
                      {seat.handRaised ? '✋ ' : ''}
                      {seat.fullName} {seat.isSelf ? '(YOU)' : ''}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Left Hanging POD LEAGUE Banner + Task Status Pills (keeps bottom carpet clear) */}
        <div className="hidden sm:flex flex-col gap-2 absolute top-3 left-3 z-10 w-36">
          <div className="rounded-xl border-2 border-yellow/80 bg-[#0A1833]/95 p-2.5 text-center shadow-xl">
            <div className="text-[9px] font-black uppercase tracking-widest text-yellow mb-1 flex items-center justify-center gap-1">
              <Award className="w-3 h-3" /> POD LEAGUE
            </div>
            <div className="text-[10px] font-bold text-slate-300 truncate">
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

          <div className="flex flex-col gap-1 pointer-events-none">
            {overlayTab === 'tasks' ? (
              <div className="flex items-center justify-between gap-1 rounded-lg bg-[#0A1833]/90 border border-white/15 px-2 py-1 text-[10px] font-bold">
                <span className="text-emerald-300">✓ {completedTasks} Done</span>
                <span className="text-slate-300">{pendingTasks} Wait</span>
              </div>
            ) : (
              <div className="rounded-lg bg-[#0A1833]/90 border border-yellow/40 px-2 py-1 text-[10px] font-bold text-yellow truncate">
                {mergedSeats.map((s) => `${s.fullName}${s.handRaised ? ' ✋' : ''}`).join(', ')}
              </div>
            )}
          </div>
        </div>

        {/* Right Top Pod Community / Study Hall Callout Card */}
        {!readOnly && (
          <Link
            href="/dash/student/games/rooms"
            className="hidden md:flex absolute top-3 right-3 z-10 flex-col rounded-xl border-2 border-emerald-400 bg-emerald-600/95 hover:bg-emerald-600 px-3.5 py-2 text-white shadow-xl transition-transform hover:-translate-y-0.5 max-w-[175px]"
          >
            <span className="text-[9px] font-black uppercase tracking-wider text-emerald-100">
              {mode === '1on1' ? 'FOCUS ROOM' : 'POD COMMUNITY'}
            </span>
            <span className="text-xs font-extrabold leading-tight mt-0.5">
              Enter Peer Study &amp; Quiz Rooms
            </span>
            <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-black text-yellow">
              Tap to join <ArrowRight className="w-3 h-3" />
            </span>
          </Link>
        )}

        {/* Top Center Compact Controls & Status (keeps marquee wall clear) */}
        <div className="absolute top-2 left-1/2 -translate-x-1/2 z-10 flex items-center justify-center gap-1.5">
          <div className="inline-flex rounded-full bg-dark/80 border border-white/15 p-0.5">
            <button
              type="button"
              onClick={() => setOverlayTab('tasks')}
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                overlayTab === 'tasks' ? 'bg-blue-600 text-white' : 'text-white/75'
              }`}
            >
              Tasks
            </button>
            <button
              type="button"
              onClick={() => setOverlayTab('roster')}
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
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
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  cameraAngle === 'room' ? 'bg-yellow text-navy' : 'text-white/75'
                }`}
              >
                Room
              </button>
              <button
                type="button"
                onClick={() => setCameraAngle('above')}
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  cameraAngle === 'above' ? 'bg-yellow text-navy' : 'text-white/75'
                }`}
              >
                From above
              </button>
            </div>
          )}
        </div>

        {/* Top Center Compact Controls (no carpet overlap) */}

        {/* Bottom-Left Hand Raise + Quick Emotes (Hidden in Parent View-Only Mode) */}
        {!readOnly && (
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
        )}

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
              {readOnly ? (
                <div className="p-2.5 border-t border-slate-200 bg-amber-50 text-[11px] font-bold text-amber-950 text-center">
                  Read-only Guardian View (Student signs in to chat)
                </div>
              ) : (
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
              )}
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
      {aiTutorTurn && !readOnly && (
        <div className="border-t-2 border-emerald-200 bg-emerald-50/90 p-4 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <div className="w-9 h-9 rounded-full overflow-hidden border-2 border-navy shrink-0 mt-0.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={TUTOR_EDINA_AVATAR.src}
                  alt="Tutor Edina"
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 text-white px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider">
                  <Sparkles className="w-3 h-3" /> Tutor Edina · Synchronized Group Lesson
                </span>
                <p className="text-xs text-emerald-950 font-semibold mt-1">{aiTutorTurn.explanation}</p>
                <p className="text-sm font-black text-navy mt-1">{aiTutorTurn.question}</p>
              </div>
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
