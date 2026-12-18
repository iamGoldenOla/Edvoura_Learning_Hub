'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Compass,
  Gamepad2,
  Glasses,
  GraduationCap,
  MonitorPlay,
  Play,
  Users,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  CAMPUS_FACULTY,
  SCHOOL_GRADES,
  getGradeDestinationRoute,
  type CampusComplex,
  type GradeBuilding,
} from '@/lib/school/grades';
import { EDVOURA_AVATARS, TUTOR_EDINA_AVATAR } from '@/lib/avatars';
import {
  createStudioAvatarCharacter,
  type StudioAvatarInstance,
} from '@/lib/three/studioAvatarBuilder';
import { speakGuidanceText, stopGuidanceAudio } from '@/lib/voice/speak';

interface Classroom360TourProps {
  complex: CampusComplex;
  initialGradeNumber?: number;
  backLabel?: string;
  doorUnlocked?: boolean;
  onClose: () => void;
}

type ClassroomHotspot = 'meet' | 'vr_games' | 'library' | 'desk';

function createWoodFloorTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  const b = document.createElement('canvas');
  b.width = 512;
  b.height = 512;
  const bCtx = b.getContext('2d');

  if (ctx && bCtx) {
    ctx.fillStyle = '#a47047';
    ctx.fillRect(0, 0, 512, 512);
    bCtx.fillStyle = '#d4d4d4';
    bCtx.fillRect(0, 0, 512, 512);

    const plankH = 32;
    const tones = ['#ac784e', '#9e6b43', '#b37f54', '#97643d', '#a67248'];
    for (let row = 0; row < 16; row++) {
      const y = row * plankH;
      const offset = ((row * 73) % 140) - 70;
      for (let x = -160; x < 512; x += 170) {
        ctx.fillStyle = tones[(row * 5 + Math.abs(x)) % tones.length];
        ctx.fillRect(x + offset + 1, y + 1, 168, plankH - 2);
        // Subtle fine oak grain lines
        ctx.fillStyle = 'rgba(68,36,12,0.11)';
        for (let g = 0; g < 4; g++) {
          ctx.fillRect(x + offset + 8, y + 5 + g * 6, 150, 1.2);
        }
        // Dark chamfered plank seams + matching bump groove
        ctx.fillStyle = 'rgba(38,18,6,0.28)';
        ctx.fillRect(x + offset, y, 170, 1.8);
        ctx.fillRect(x + offset, y, 1.8, plankH);

        bCtx.fillStyle = '#555555';
        bCtx.fillRect(x + offset, y, 170, 2);
        bCtx.fillRect(x + offset, y, 2, plankH);
      }
    }
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(5, 6);
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(5, 6);

  return { map, bumpMap };
}

function createLaptopScreenTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 160;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0B162C';
    ctx.fillRect(0, 0, 256, 160);
    ctx.fillStyle = '#1E3A8A';
    ctx.fillRect(8, 8, 240, 24);
    ctx.fillStyle = '#F5C518';
    ctx.fillRect(16, 16, 68, 8);
    ctx.fillStyle = '#16284C';
    ctx.fillRect(8, 38, 148, 110);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(18, 52, 92, 8);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(18, 70, 118, 6);
    ctx.fillRect(18, 84, 102, 6);
    ctx.fillRect(18, 98, 124, 6);
    ctx.fillStyle = '#22C55E';
    ctx.fillRect(18, 118, 56, 16);
    ctx.fillStyle = '#132445';
    ctx.fillRect(164, 38, 84, 110);
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(206, 92, 24, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWallPosterTexture(title: string, badge: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 384;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#fdf8ef';
    ctx.fillRect(0, 0, 384, 256);
    ctx.strokeStyle = '#0A1628';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 374, 246);
    ctx.fillStyle = '#0A1628';
    ctx.fillRect(18, 18, 348, 48);
    ctx.fillStyle = '#F5C518';
    ctx.font = '800 20px system-ui, sans-serif';
    ctx.fillText(badge, 32, 48);
    ctx.fillStyle = '#1D4ED8';
    ctx.beginPath();
    ctx.arc(110, 154, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#22C55E';
    ctx.beginPath();
    ctx.arc(102, 144, 20, 0, Math.PI * 2);
    ctx.arc(128, 166, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0A1628';
    ctx.font = '800 22px system-ui, sans-serif';
    ctx.fillText(title, 180, 136);
    ctx.fillStyle = '#475569';
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillText('Curriculum Matrix™', 180, 166);
    ctx.fillText('Live 1-on-1 Mastery', 180, 192);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createClassroomAvatarSprite(opts: {
  name: string;
  sublabel: string;
  portraitSrc: string;
  isTutor?: boolean;
}) {
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 96;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  const paint = (img?: HTMLImageElement) => {
    if (!ctx) return;
    ctx.clearRect(0, 0, 320, 96);

    // Compact glassmorphism seat pill (zero oversized floating blocks!)
    ctx.fillStyle = 'rgba(10, 22, 40, 0.88)';
    ctx.beginPath();
    ctx.roundRect(14, 14, 292, 68, 34);
    ctx.fill();
    ctx.strokeStyle = opts.isTutor ? '#F5C518' : 'rgba(56, 189, 248, 0.85)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Small circular avatar portrait inside pill
    const cx = 52;
    const cy = 48;
    const r = 24;
    ctx.save();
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
    ctx.strokeStyle = opts.isTutor ? '#F5C518' : '#FFFFFF';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 23px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(opts.name.slice(0, 14), 88, 46);

    ctx.fillStyle = opts.isTutor ? '#F5C518' : '#7DD3FC';
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillText(opts.sublabel.slice(0, 22), 88, 67);

    tex.needsUpdate = true;
  };

  paint();
  if (typeof window !== 'undefined' && opts.portraitSrc) {
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => paint(img);
    img.src = opts.portraitSrc;
  }

  const spriteMat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: true });
  const sprite = new THREE.Sprite(spriteMat);
  sprite.scale.set(0.84, 0.25, 1);
  return { sprite, tex, spriteMat };
}

const SKIN_TONES = ['#6B3E26', '#8D5524', '#A4643A', '#C68642', '#7E4A2B'];

function buildClassroomPersonMesh(
  track: <T extends { dispose: () => void }>(d: T) => T,
  opts: { shirtHex: string; hairHex: string; skinHex?: string; styleVariant?: number; isTutor?: boolean },
) {
  const group = new THREE.Group();
  const v = opts.styleVariant ?? 0;
  const skinMat = track(
    new THREE.MeshStandardMaterial({
      color: opts.skinHex || SKIN_TONES[v % SKIN_TONES.length],
      roughness: 0.52,
      metalness: 0.04,
    }),
  );
  const hairMat = track(new THREE.MeshStandardMaterial({ color: opts.hairHex, roughness: 0.72 }));
  const blazerMat = track(new THREE.MeshStandardMaterial({ color: opts.shirtHex, roughness: 0.55 }));
  const collarMat = track(new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.48 }));
  const tieMat = track(new THREE.MeshStandardMaterial({ color: '#F5C518', roughness: 0.45 }));
  const pantsMat = track(new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.72 }));
  const eyeWhiteMat = track(new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.25 }));
  const eyePupilMat = track(new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.15 }));

  const baseHipY = opts.isTutor ? 0.76 : 0.48;

  // Sculpted torso blazer with rounded shoulders
  const torso = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.165, 0.28, 8, 16)), blazerMat);
  torso.scale.set(1.12, 1.0, 0.78);
  torso.position.y = baseHipY + 0.26;
  torso.castShadow = true;
  group.add(torso);

  const shoulderPad = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.085, 0.28, 6, 12)), blazerMat);
  shoulderPad.rotation.z = Math.PI / 2;
  shoulderPad.position.y = baseHipY + 0.42;
  shoulderPad.castShadow = true;
  group.add(shoulderPad);

  // Crisp white shirt collar + academy tie accent facing front (+Z in local rig)
  const collar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.085, 0.105, 0.09, 14)), collarMat);
  collar.position.y = baseHipY + 0.49;
  group.add(collar);
  const tie = new THREE.Mesh(track(new THREE.BoxGeometry(0.045, 0.2, 0.03)), tieMat);
  tie.position.set(0, baseHipY + 0.35, 0.13);
  group.add(tie);

  // Neck + Sculpted Head Group (allows subtle attentive head glance animation!)
  const headPivot = new THREE.Group();
  headPivot.name = 'headPivot';
  headPivot.position.set(0, baseHipY + 0.56, 0);

  const neck = new THREE.Mesh(track(new THREE.CylinderGeometry(0.055, 0.065, 0.09, 12)), skinMat);
  neck.position.y = 0.02;
  headPivot.add(neck);

  const cranium = new THREE.Mesh(track(new THREE.SphereGeometry(0.155, 22, 18)), skinMat);
  cranium.scale.set(0.95, 1.08, 0.98);
  cranium.position.y = 0.165;
  cranium.castShadow = true;
  headPivot.add(cranium);

  // Expressive sculpted eyes + brows + ears
  for (const ex of [-0.052, 0.052]) {
    const sclera = new THREE.Mesh(track(new THREE.SphereGeometry(0.022, 10, 10)), eyeWhiteMat);
    sclera.position.set(ex, 0.175, 0.136);
    const iris = new THREE.Mesh(track(new THREE.SphereGeometry(0.013, 10, 10)), eyePupilMat);
    iris.position.set(ex, 0.175, 0.15);
    const brow = new THREE.Mesh(track(new THREE.BoxGeometry(0.042, 0.01, 0.015)), hairMat);
    brow.position.set(ex, 0.205, 0.142);
    headPivot.add(sclera, iris, brow);
  }
  for (const earX of [-0.148, 0.148]) {
    const ear = new THREE.Mesh(track(new THREE.SphereGeometry(0.028, 10, 10)), skinMat);
    ear.scale.set(0.55, 1.1, 0.8);
    ear.position.set(earX, 0.16, 0.0);
    headPivot.add(ear);
  }

  // Sculpted 3D Hair Variations (Curls / Afro Puffs / Braids / Taper Fade)
  const hairCap = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.162, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.6)),
    hairMat,
  );
  hairCap.scale.set(0.98, 1.08, 1.02);
  hairCap.position.set(0, 0.18, -0.015);
  hairCap.castShadow = true;
  headPivot.add(hairCap);

  if (v % 3 === 0) {
    // Double top afro puffs / buns
    for (const bx of [-0.11, 0.11]) {
      const puff = new THREE.Mesh(track(new THREE.SphereGeometry(0.075, 14, 12)), hairMat);
      puff.position.set(bx, 0.31, -0.04);
      headPivot.add(puff);
    }
  } else if (v % 3 === 1) {
    // Neat swept curls at crown & nape
    const crown = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.08, 0.12, 6, 12)), hairMat);
    crown.rotation.z = Math.PI / 2;
    crown.position.set(0, 0.31, 0.01);
    headPivot.add(crown);
  } else {
    // Sleek back ponytail / bun
    const bun = new THREE.Mesh(track(new THREE.SphereGeometry(0.068, 12, 12)), hairMat);
    bun.position.set(0, 0.21, -0.175);
    headPivot.add(bun);
  }

  group.add(headPivot);

  // Articulated Arms (angled forward when seated at laptop desk)
  const armBaseY = baseHipY + 0.41;
  const makeArm = (side: -1 | 1) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.21, armBaseY, 0.02);
    const upper = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.046, 0.18, 6, 10)), blazerMat);
    upper.position.set(0, -0.11, 0.04);
    upper.rotation.x = opts.isTutor ? -0.15 : -0.68;
    const fore = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.04, 0.18, 6, 10)), blazerMat);
    fore.position.set(side * -0.03, -0.21, 0.21);
    fore.rotation.x = opts.isTutor ? -0.35 : -1.38;
    const hand = new THREE.Mesh(track(new THREE.SphereGeometry(0.042, 10, 10)), skinMat);
    hand.position.set(side * -0.05, -0.22, 0.32);
    armPivot.add(upper, fore, hand);
    return armPivot;
  };

  const leftArm = makeArm(-1);
  leftArm.name = 'leftArm';
  const rightArm = makeArm(1);
  rightArm.name = 'rightArm';
  group.add(leftArm, rightArm);

  if (opts.isTutor) {
    const legL = new THREE.Mesh(track(new THREE.CylinderGeometry(0.068, 0.06, 0.76, 12)), pantsMat);
    legL.position.set(-0.09, 0.38, 0);
    const legR = new THREE.Mesh(track(new THREE.CylinderGeometry(0.068, 0.06, 0.76, 12)), pantsMat);
    legR.position.set(0.09, 0.38, 0);
    group.add(legL, legR);
  } else {
    // Seated thighs forward + shins down
    for (const lx of [-0.085, 0.085]) {
      const thigh = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.058, 0.24, 6, 10)), pantsMat);
      thigh.rotation.x = Math.PI / 2;
      thigh.position.set(lx, baseHipY - 0.02, 0.14);
      const shin = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.05, 0.28, 6, 10)), pantsMat);
      shin.position.set(lx, baseHipY - 0.22, 0.26);
      group.add(thigh, shin);
    }
  }

  return group;
}

function drawSmartMeetScreenCanvas(
  canvas: HTMLCanvasElement,
  heading: string,
  subheading: string,
  bullets: string[],
  accentColor: string,
  footerText = 'GOOGLE MEET / WEBRTC LIVE CLASS · CLICK SCREEN TO TOGGLE WORKED DEMO',
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Modern 4K obsidian interactive smart display (replaces old chalkboard)
  ctx.fillStyle = '#0B1528';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Sleek titanium bezel
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, canvas.width - 14, canvas.height - 14);

  // Google Meet / WebRTC Top Session Bar
  ctx.fillStyle = '#111F38';
  ctx.fillRect(14, 14, canvas.width - 28, 46);
  ctx.fillStyle = '#22C55E';
  ctx.beginPath();
  ctx.arc(40, 37, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillText('GOOGLE MEET · WEBRTC LIVE SMARTBOARD', 58, 42);

  // Right status pill inside top bar
  ctx.fillStyle = accentColor;
  ctx.fillRect(canvas.width - 235, 22, 206, 30);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 13px system-ui, sans-serif';
  ctx.fillText('HD SCREEN SHARE + QUIZ', canvas.width - 220, 42);

  // Shared Whiteboard Main Pane (Left 72%)
  const paneX = 28;
  const paneW = 684;
  ctx.fillStyle = '#13233F';
  ctx.fillRect(paneX, 72, paneW, 304);
  ctx.strokeStyle = 'rgba(56,189,248,0.28)';
  ctx.lineWidth = 2;
  ctx.strokeRect(paneX, 72, paneW, 304);

  // Heading inside shared board
  ctx.fillStyle = accentColor;
  ctx.fillRect(paneX + 14, 86, 8, 50);
  ctx.fillStyle = '#F5C518';
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText(heading.slice(0, 38), paneX + 34, 108);
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillText(subheading.slice(0, 56), paneX + 34, 134);

  // Whiteboard bullets
  ctx.font = '600 17px system-ui, sans-serif';
  bullets.slice(0, 5).forEach((line, idx) => {
    ctx.fillStyle = '#38BDF8';
    ctx.fillText('▸', paneX + 26, 174 + idx * 38);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillText(line.slice(0, 52), paneX + 48, 174 + idx * 38);
  });

  // Google Meet Participant Video Tiles Column (Right 28%)
  const tileX = 726;
  const tileW = 270;
  const speakers = [
    { name: 'Akinola Olujobi', role: 'Director of Studies', badge: '#F5C518', shirt: '#1E3A8A' },
    { name: 'Richard Omoniyi', role: 'Head of STEM · Math', badge: '#38BDF8', shirt: '#0F766E' },
    { name: '3plef', role: 'Literacy & Digital Tutor', badge: '#4ADE80', shirt: '#6D28D9' },
  ];
  speakers.forEach((sp, i) => {
    const ty = 72 + i * 104;
    ctx.fillStyle = '#172A4A';
    ctx.fillRect(tileX, ty, tileW, 96);
    ctx.strokeStyle = i === 0 ? '#22C55E' : 'rgba(255,255,255,0.16)';
    ctx.lineWidth = i === 0 ? 3 : 1.5;
    ctx.strokeRect(tileX, ty, tileW, 96);

    // Stylized live camera avatar portrait inside tile
    ctx.fillStyle = sp.shirt;
    ctx.beginPath();
    ctx.arc(tileX + 46, ty + 62, 22, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#8D5524';
    ctx.beginPath();
    ctx.arc(tileX + 46, ty + 36, 14, 0, Math.PI * 2);
    ctx.fill();

    // Name + live mic status
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.fillText(sp.name, tileX + 82, ty + 42);
    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText(sp.role, tileX + 82, ty + 62);
    ctx.fillStyle = sp.badge;
    ctx.fillRect(tileX + 82, ty + 72, 64, 15);
    ctx.fillStyle = '#0A1628';
    ctx.font = '800 10px system-ui, sans-serif';
    ctx.fillText('LIVE CAM', tileX + 88, ty + 83);
  });

  // Bottom Interactive Toolbar Strip
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(14, canvas.height - 52, canvas.width - 28, 38);
  ctx.fillStyle = '#F5C518';
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillText(footerText, 30, canvas.height - 28);
  ctx.fillStyle = '#38BDF8';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText('VR LAB · MATHMOTION · GAMES', canvas.width - 245, canvas.height - 28);
}

export default function Classroom360Tour({
  complex,
  initialGradeNumber,
  backLabel = 'Back to School Grounds',
  doorUnlocked = true,
  onClose,
}: Classroom360TourProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const boardCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const boardTextureRef = useRef<THREE.CanvasTexture | null>(null);
  const lookYawSetterRef = useRef<((yaw: number, pitch?: number) => void) | null>(null);

  const [lessonActive, setLessonActive] = useState(false);
  const [activeHotspot, setActiveHotspot] = useState<ClassroomHotspot | null>(null);
  const [edinaSpeaking, setEdinaSpeaking] = useState(false);
  const [edinaMuted, setEdinaMuted] = useState(false);
  const [edinaCardOpen, setEdinaCardOpen] = useState(true);
  const [infoCardOpen, setInfoCardOpen] = useState(true);
  const playedWelcomeRef = useRef(false);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      if (window.innerWidth < 768) {
        setInfoCardOpen(false);
      }
    });
    return () => window.cancelAnimationFrame(id);
  }, []);

  const complexGrades = useMemo(
    () =>
      complex.gradeNumbers
        .map((n) => SCHOOL_GRADES.find((g) => g.gradeNumber === n))
        .filter((g): g is GradeBuilding => Boolean(g)),
    [complex],
  );

  const [activeGradeNum, setActiveGradeNum] = useState<number | null>(() => {
    if (initialGradeNumber && complex.gradeNumbers.includes(initialGradeNumber)) {
      return initialGradeNumber;
    }
    return complex.gradeNumbers[0] ?? null;
  });

  const activeGrade = useMemo(
    () => (activeGradeNum ? complexGrades.find((g) => g.gradeNumber === activeGradeNum) ?? null : null),
    [activeGradeNum, complexGrades],
  );

  // Sync Escape key + cleanup Edina voice audio on exit
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopGuidanceAudio();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      stopGuidanceAudio();
    };
  }, [onClose]);

  const edinaPitchText = useMemo(() => {
    const roomTitle = activeGrade
      ? `Grade ${activeGrade.gradeNumber}, ${activeGrade.gemstoneName}`
      : complex.shortLabel;
    return `Welcome to Edvoura Learning Hub! Inside ${roomTitle}, your child learns live with dedicated educators over Google Meet. Students explore interactive science labs, visual math tools, our digital book library, and quiz pods. Click Enroll Child on the right to sign up now and unlock your personalized dashboard.`;
  }, [activeGrade, complex.shortLabel]);

  const playEdinaWelcome = () => {
    setEdinaMuted(false);
    setEdinaCardOpen(true);
    setEdinaSpeaking(true);
    speakGuidanceText(edinaPitchText, {
      rate: 0.98,
      onDone: () => setEdinaSpeaking(false),
    });
  };

  // Trigger Tutor Edina's <30s voice welcome right after the classroom doors swing open
  useEffect(() => {
    if (!doorUnlocked || playedWelcomeRef.current || edinaMuted) return;
    playedWelcomeRef.current = true;
    const t = window.setTimeout(() => {
      setEdinaSpeaking(true);
      speakGuidanceText(edinaPitchText, {
        rate: 0.98,
        onDone: () => setEdinaSpeaking(false),
      });
    }, 280);
    return () => window.clearTimeout(t);
  }, [doorUnlocked, edinaMuted, edinaPitchText]);

  // Repaint front chalkboard dynamically when grade/class or Live Mini-Lesson mode changes
  useEffect(() => {
    const canvas = boardCanvasRef.current;
    const tex = boardTextureRef.current;
    if (!canvas || !tex) return;

    if (lessonActive) {
      if (complex.id === 'staff-quarters') {
        drawSmartMeetScreenCanvas(
          canvas,
          'LIVE SESSION · AKINOLA, RICHARD & 3PLEF',
          'Google Meet / WebRTC Mastery · 1-on-1 & Group Rooms',
          [
            '1. Live Google Meet HD Video + Co-Annotation Whiteboard',
            '2. 3D VR & MathMotion Visual Concept Simulation',
            '3. Multiplayer Educational Quiz & Timed Challenges',
            '4. Parent Portal Instant Progress & Recording Summary',
            'Directed by Akinola Olujobi · Taught by Richard Omoniyi & 3plef',
          ],
          '#F5C518',
          'LIVE WEBRTC CLASSROOM DEMO · CLICK SCREEN FOR OVERVIEW',
        );
      } else if (activeGrade && activeGrade.gradeNumber <= 3) {
        drawSmartMeetScreenCanvas(
          canvas,
          `WEBRTC CLASS · GRADE ${activeGrade.gradeNumber} (${activeGrade.gemstoneName})`,
          'Phonics Games Arena + 3D Interactive Fractions',
          [
            'Google Meet Warm-Up: Sound Blend "br-ight" -> Bright Star!',
            'VR Object Drag: Combine 1/4 + 2/4 = 3/4 Interactive Pie',
            'Mini-Game Challenge: Beat the clock for +10 Learning Gems',
            'Tutor Coaching with Richard Omoniyi & 3plef',
          ],
          activeGrade.accentColor,
          'LIVE WEBRTC CLASSROOM DEMO · CLICK SCREEN FOR SYLLABUS',
        );
      } else if (activeGrade && activeGrade.gradeNumber <= 9) {
        drawSmartMeetScreenCanvas(
          canvas,
          `WEBRTC LAB · GRADE ${activeGrade.gradeNumber} (${activeGrade.gemstoneName})`,
          'MathMotion™ 3D Proof + Multiplayer Quiz Duel',
          [
            'Interactive Board: 3(x + 4) = 27 -> x = 5 with live graphing',
            'VR Science & Anatomy: Inspect 3D Heart & Molecular Models',
            'Multiplayer Quiz Arena: Group Competition & Coding Studio',
            'Guided by Richard Omoniyi (STEM) & 3plef (Literacy & Code)',
          ],
          activeGrade.accentColor,
          'LIVE WEBRTC CLASSROOM DEMO · CLICK SCREEN FOR SYLLABUS',
        );
      } else {
        drawSmartMeetScreenCanvas(
          canvas,
          `LIVE DRILL · ${activeGrade ? `GRADE ${activeGrade.gradeNumber}` : complex.shortLabel}`,
          'Google Meet Seminar + CBT Simulator + 3D STEM Lab',
          [
            'Worked Proof: v = u + at  |  f(x) = (x - 2)(x - 3)',
            'Virtual Lab: Interactive Physics, Chemistry & Anatomy 3D',
            'Assembly & Quiz Challenge: Group Logic & Soft Skills',
            'Led by Director of Studies Akinola Olujobi, Richard Omoniyi & 3plef',
          ],
          activeGrade ? activeGrade.accentColor : complex.accentColor,
          'LIVE WEBRTC CLASSROOM DEMO · CLICK SCREEN FOR OVERVIEW',
        );
      }
      tex.needsUpdate = true;
      return;
    }

    if (activeGrade) {
      drawSmartMeetScreenCanvas(
        canvas,
        `GRADE ${activeGrade.gradeNumber} · ${activeGrade.gemstoneName.toUpperCase()}`,
        `${activeGrade.wing} Wing · ${activeGrade.ageRange} — ${activeGrade.tagline}`,
        activeGrade.subjects.map((s) => `Core Track: ${s}`),
        activeGrade.accentColor,
      );
    } else if (complex.id === 'staff-quarters') {
      drawSmartMeetScreenCanvas(
        canvas,
        'STAFF QUARTERS & FACULTY HALL',
        complex.wingBadge,
        [
          'Akinola Olujobi — Director of Studies & Founder',
          'Richard Omoniyi — Head of STEM & Quantitative Tutoring',
          '3plef — Academic & Curriculum Tutor (Literacy & Code)',
          'Tracks: Grades 1–12 · IGCSE · TOEFL · WAEC · NECO · JAMB',
          'Powered by Google Meet WebRTC, 3D VR Labs & Games',
        ],
        complex.accentColor,
      );
    } else {
      drawSmartMeetScreenCanvas(
        canvas,
        complex.name.toUpperCase(),
        complex.wingBadge,
        complex.tracks,
        complex.accentColor,
      );
    }
    tex.needsUpdate = true;
  }, [activeGrade, complex, lessonActive]);

  // Mount Three.js 360° Interior Classroom
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(d: T): T => {
      disposables.push(d);
      return d;
    };

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#dbe6e2');

    // Architectural IBL Studio Reflections for realistic chrome, glass & polished oak sheen
    const pmrem = track(new THREE.PMREMGenerator(renderer));
    const roomEnv = track(pmrem.fromScene(new RoomEnvironment(), 0.04));
    scene.environment = roomEnv.texture;

    // Camera positioned behind back aisle with wide unobstructed view of Smart Board, Tutor Edina & pupils
    const camera = new THREE.PerspectiveCamera(width < 768 ? 66 : 56, width / height, 0.1, 80);
    camera.position.set(0.25, 2.48, 5.55);

    // Multi-tier Architectural Lighting + Soft Window Shadows
    const hemi = new THREE.HemisphereLight(0xfdfbf7, 0xb89572, 1.15);
    scene.add(hemi);
    const sunBeam = new THREE.DirectionalLight(0xfff5dc, 2.1);
    sunBeam.position.set(6.5, 5.8, 3.2);
    sunBeam.castShadow = true;
    sunBeam.shadow.mapSize.set(1024, 1024);
    sunBeam.shadow.camera.near = 1;
    sunBeam.shadow.camera.far = 22;
    sunBeam.shadow.camera.left = -8;
    sunBeam.shadow.camera.right = 8;
    sunBeam.shadow.camera.top = 7;
    sunBeam.shadow.camera.bottom = -7;
    sunBeam.shadow.bias = -0.0005;
    scene.add(sunBeam);

    const fillLight = new THREE.DirectionalLight(0xdbeafe, 0.75);
    fillLight.position.set(-5.5, 4.2, 2.5);
    scene.add(fillLight);

    const ceilingLightMid = new THREE.PointLight(0xfff9ec, 1.1, 20);
    ceilingLightMid.position.set(0, 3.2, 0.4);
    scene.add(ceilingLightMid);

    const stageSpot = new THREE.PointLight(0xfffbeb, 1.35, 14);
    stageSpot.position.set(-2.0, 2.95, -4.6);
    scene.add(stageSpot);

    const wallMat = track(new THREE.MeshStandardMaterial({ color: '#efeae0', roughness: 0.9, metalness: 0.02 }));
    const ceilingMat = track(new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.92 }));
    const { map: floorTex, bumpMap: floorBump } = createWoodFloorTextures();
    track(floorTex);
    track(floorBump);
    const floorMat = track(
      new THREE.MeshStandardMaterial({
        map: floorTex,
        bumpMap: floorBump,
        bumpScale: 0.015,
        roughness: 0.46,
        metalness: 0.06,
      }),
    );
    const sunPatchMat = track(new THREE.MeshBasicMaterial({ color: '#fef08a', transparent: true, opacity: 0.16, depthWrite: false }));
    const oakMat = track(new THREE.MeshStandardMaterial({ color: '#9c663b', roughness: 0.48, metalness: 0.05 }));
    const darkOakMat = track(new THREE.MeshStandardMaterial({ color: '#6b4223', roughness: 0.56, metalness: 0.05 }));
    const chromeMat = track(new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.25, metalness: 0.85 }));
    const metalMat = track(new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.38, metalness: 0.65 }));
    const cushionMat = track(new THREE.MeshStandardMaterial({ color: '#1e3a8a', roughness: 0.78 }));
    const darkNavyMat = track(new THREE.MeshStandardMaterial({ color: '#0a1628', roughness: 0.45, metalness: 0.2 }));
    const globeSeaMat = track(new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.35, metalness: 0.1 }));
    const globeLandMat = track(new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.6 }));
    const windowGlassMat = track(
      new THREE.MeshPhysicalMaterial({
        color: '#bae6fd',
        roughness: 0.1,
        metalness: 0.05,
        transmission: 0.35,
        transparent: true,
        opacity: 0.88,
      }),
    );
    const lightPanelMat = track(
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        emissive: '#fff9db',
        emissiveIntensity: 1.15,
        roughness: 0.2,
      }),
    );
    const laptopTex = track(createLaptopScreenTexture());
    const studentScreenMat = track(
      new THREE.MeshStandardMaterial({
        map: laptopTex,
        emissiveMap: laptopTex,
        emissive: '#ffffff',
        emissiveIntensity: 0.55,
        roughness: 0.22,
      }),
    );
    const paperMat = track(new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.85 }));

    const hotspotMeshes: THREE.Object3D[] = [];
    const makeBox = (
      w: number,
      h: number,
      d: number,
      mat: THREE.Material,
      x: number,
      y: number,
      z: number,
      hotspot?: ClassroomHotspot,
      castShadow = false,
      receiveShadow = true,
    ) => {
      const m = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), mat);
      m.position.set(x, y, z);
      m.castShadow = castShadow;
      m.receiveShadow = receiveShadow;
      if (hotspot) {
        m.userData.hotspot = hotspot;
        hotspotMeshes.push(m);
      }
      scene.add(m);
      return m;
    };

    // Room Shell (12m wide x 3.6m high x 14m deep) + Oak Wainscoting & Charcoal Baseboards
    makeBox(12, 0.1, 14, floorMat, 0, -0.05, 0, undefined, false, true);
    makeBox(12, 0.1, 14, ceilingMat, 0, 3.65, 0, undefined, false, false);
    makeBox(12, 3.6, 0.2, wallMat, 0, 1.8, -6.9); // Front board wall
    makeBox(12, 3.6, 0.2, wallMat, 0, 1.8, 6.9);  // Back wall
    makeBox(0.2, 3.6, 14, wallMat, -5.9, 1.8, 0); // Left bookcase wall
    makeBox(0.2, 3.6, 14, wallMat, 5.9, 1.8, 0);  // Right sunlit window wall

    // Architectural Wainscoting Dado Rail & Baseboard Skirting
    makeBox(11.8, 0.96, 0.04, darkOakMat, 0, 0.48, -6.79);
    makeBox(11.8, 0.06, 0.08, oakMat, 0, 0.98, -6.78);
    makeBox(11.8, 0.12, 0.05, metalMat, 0, 0.06, -6.78);
    makeBox(0.04, 0.96, 13.8, darkOakMat, -5.79, 0.48, 0);
    makeBox(0.08, 0.06, 13.8, oakMat, -5.78, 0.98, 0);
    makeBox(0.04, 0.96, 13.8, darkOakMat, 5.79, 0.48, 0);
    makeBox(0.08, 0.06, 13.8, oakMat, 5.78, 0.98, 0);

    // Subtle Sunlight Patches + Soft Diagonal Sunbeams on Oak Floor
    const rayMat = track(
      new THREE.MeshBasicMaterial({
        color: '#fef3c7',
        transparent: true,
        opacity: 0.085,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    for (const pz of [-3.2, 0.4, 3.8]) {
      const patch = new THREE.Mesh(track(new THREE.PlaneGeometry(3.2, 2.0)), sunPatchMat);
      patch.rotation.x = -Math.PI / 2;
      patch.position.set(2.45, 0.008, pz);
      scene.add(patch);

      const sunRay = new THREE.Mesh(track(new THREE.PlaneGeometry(2.1, 4.4)), rayMat);
      sunRay.position.set(4.1, 1.45, pz);
      sunRay.rotation.y = Math.PI / 2;
      sunRay.rotation.x = 0.62;
      scene.add(sunRay);
    }

    // Modern Recessed Acoustic Ceiling LED Luminaires
    for (const lz of [-4.2, -0.2, 3.8]) {
      for (const lx of [-2.8, 2.8]) {
        makeBox(1.65, 0.07, 0.68, metalMat, lx, 3.57, lz, undefined, false, false);
        makeBox(1.52, 0.04, 0.54, lightPanelMat, lx, 3.55, lz, undefined, false, false);
      }
    }

    // Front Interactive Google Meet / WebRTC 4K Smart Display (Hotspot: 'meet')
    const bCanvas = document.createElement('canvas');
    bCanvas.width = 1024;
    bCanvas.height = 440;
    boardCanvasRef.current = bCanvas;
    if (activeGrade) {
      drawSmartMeetScreenCanvas(
        bCanvas,
        `GRADE ${activeGrade.gradeNumber} · ${activeGrade.gemstoneName.toUpperCase()}`,
        `${activeGrade.wing} Wing · ${activeGrade.ageRange} — ${activeGrade.tagline}`,
        activeGrade.subjects.map((s) => `Core Track: ${s}`),
        activeGrade.accentColor,
      );
    } else if (complex.id === 'staff-quarters') {
      drawSmartMeetScreenCanvas(
        bCanvas,
        'STAFF QUARTERS & FACULTY LOUNGE',
        complex.wingBadge,
        CAMPUS_FACULTY.slice(0, 5).map((t) => `${t.name} — ${t.title}`),
        complex.accentColor,
      );
    } else {
      drawSmartMeetScreenCanvas(
        bCanvas,
        complex.name.toUpperCase(),
        complex.wingBadge,
        complex.tracks,
        complex.accentColor,
      );
    }
    const bTex = track(new THREE.CanvasTexture(bCanvas));
    bTex.colorSpace = THREE.SRGBColorSpace;
    boardTextureRef.current = bTex;

    // Smartboard Wall Frame + Google Meet Camera Bar
    makeBox(5.82, 2.42, 0.09, metalMat, 0, 1.92, -6.77, 'meet');
    makeBox(0.95, 0.14, 0.18, darkNavyMat, 0, 3.21, -6.74, 'meet');
    makeBox(0.14, 0.07, 0.2, track(new THREE.MeshBasicMaterial({ color: '#22c55e' })), 0, 3.21, -6.72, 'meet');
    const boardPlane = new THREE.Mesh(
      track(new THREE.PlaneGeometry(5.6, 2.25)),
      track(new THREE.MeshBasicMaterial({ map: bTex })),
    );
    boardPlane.position.set(0, 1.92, -6.71);
    boardPlane.userData.hotspot = 'meet';
    hotspotMeshes.push(boardPlane);
    scene.add(boardPlane);

    // Animated Brushed-Chrome Classroom Wall Clock above Smartboard
    const clockGroup = new THREE.Group();
    clockGroup.position.set(0, 3.39, -6.74);
    const clockRim = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 24)),
      chromeMat,
    );
    clockRim.rotation.x = Math.PI / 2;
    const clockFace = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.21, 0.21, 0.065, 24)),
      track(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35 })),
    );
    clockFace.rotation.x = Math.PI / 2;
    const hourHand = new THREE.Mesh(track(new THREE.BoxGeometry(0.02, 0.1, 0.02)), metalMat);
    hourHand.position.set(0.03, 0.03, 0.04);
    hourHand.rotation.z = -0.6;
    const secHandPivot = new THREE.Group();
    secHandPivot.position.z = 0.045;
    const secHand = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.01, 0.16, 0.01)),
      track(new THREE.MeshBasicMaterial({ color: '#ef4444' })),
    );
    secHand.position.y = 0.065;
    secHandPivot.add(secHand);
    clockGroup.add(clockRim, clockFace, hourHand, secHandPivot);
    scene.add(clockGroup);

    // Left Pinboard + Right Framed Academic World Charter Poster
    makeBox(2.26, 1.26, 0.06, oakMat, -4.25, 2.02, -6.77);
    makeBox(2.12, 1.12, 0.07, track(new THREE.MeshStandardMaterial({ color: '#d6a972', roughness: 0.9 })), -4.25, 2.02, -6.76);

    const posterTex = track(createWallPosterTexture('Global Learning', 'EDVOURA CHARTER'));
    makeBox(2.22, 1.5, 0.05, metalMat, 4.15, 2.0, -6.77);
    const posterMesh = new THREE.Mesh(
      track(new THREE.PlaneGeometry(2.1, 1.4)),
      track(new THREE.MeshBasicMaterial({ map: posterTex })),
    );
    posterMesh.position.set(4.15, 2.0, -6.73);
    scene.add(posterMesh);

    // Sculpted Educator Lectern + Teacher Desk + Spinning Globe (Hotspot: 'desk')
    makeBox(2.3, 0.07, 0.95, oakMat, -3.35, 0.78, -5.05, 'desk', true);
    makeBox(0.82, 0.74, 0.86, darkOakMat, -4.02, 0.37, -5.05, 'desk', true);
    makeBox(0.07, 0.74, 0.82, chromeMat, -2.26, 0.37, -5.05, 'desk', true);
    // Open Laptop on Teacher Desk
    makeBox(0.46, 0.025, 0.3, chromeMat, -3.45, 0.83, -5.02, 'desk');
    makeBox(0.44, 0.27, 0.02, studentScreenMat, -3.45, 0.96, -4.87, 'desk');

    const globeGroup = new THREE.Group();
    globeGroup.position.set(-2.55, 1.09, -5.05);
    const globe = new THREE.Mesh(track(new THREE.SphereGeometry(0.22, 20, 20)), globeSeaMat);
    globe.castShadow = true;
    globe.userData.hotspot = 'desk';
    hotspotMeshes.push(globe);
    const landBand = new THREE.Mesh(track(new THREE.SphereGeometry(0.223, 14, 10, 0.5, 2.2, 0.7, 1.4)), globeLandMat);
    const stand = new THREE.Mesh(track(new THREE.CylinderGeometry(0.03, 0.12, 0.28, 12)), chromeMat);
    stand.position.y = -0.18;
    globeGroup.add(globe, landBand, stand);
    scene.add(globeGroup);

    // Interactive 3D VR, Robotics & Games Pod (Front Right, Hotspot: 'vr_games')
    const vrScreenMat = track(
      new THREE.MeshStandardMaterial({ color: '#0284c7', emissive: '#0369a1', emissiveIntensity: 0.75, roughness: 0.18 }),
    );
    const vrHoloMat = track(
      new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.65, wireframe: true }),
    );
    makeBox(2.2, 0.08, 1.0, darkNavyMat, 3.65, 0.78, -4.9, 'vr_games', true);
    makeBox(0.1, 0.74, 0.86, chromeMat, 2.7, 0.37, -4.9, 'vr_games', true);
    makeBox(0.1, 0.74, 0.86, chromeMat, 4.6, 0.37, -4.9, 'vr_games', true);
    makeBox(0.95, 0.62, 0.06, darkNavyMat, 3.15, 1.18, -5.25, 'vr_games');
    makeBox(0.86, 0.52, 0.07, vrScreenMat, 3.15, 1.18, -5.23, 'vr_games');
    makeBox(0.95, 0.62, 0.06, darkNavyMat, 4.18, 1.18, -5.25, 'vr_games');
    makeBox(0.86, 0.52, 0.07, vrScreenMat, 4.18, 1.18, -5.23, 'vr_games');
    const vrPodGroup = new THREE.Group();
    vrPodGroup.position.set(3.65, 1.48, -4.75);
    const vrCore = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.24, 0)), vrHoloMat);
    vrCore.userData.hotspot = 'vr_games';
    hotspotMeshes.push(vrCore);
    const vrRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.35, 0.022, 10, 32)),
      track(new THREE.MeshStandardMaterial({ color: '#f5c518', emissive: '#d97706', emissiveIntensity: 0.4, metalness: 0.6, roughness: 0.25 })),
    );
    vrRing.rotation.x = Math.PI / 3;
    vrPodGroup.add(vrCore, vrRing);
    scene.add(vrPodGroup);

    // Ergonomic Student Desks, Cushioned Chairs, Ultrabooks & Open Notebooks
    for (const rz of [-2.7, -0.5, 1.7]) {
      for (const cx of [-3.1, 0, 3.1]) {
        // Oak desk top + metal modesty rim
        makeBox(1.56, 0.06, 0.84, oakMat, cx, 0.74, rz, undefined, true);
        makeBox(1.5, 0.04, 0.78, metalMat, cx, 0.70, rz);
        for (const lx of [-0.66, 0.66]) {
          for (const lz of [-0.33, 0.33]) {
            makeBox(0.055, 0.72, 0.055, chromeMat, cx + lx, 0.36, rz + lz, undefined, true);
          }
        }
        // Ergonomic chair seat cushion + cushioned backrest + chrome base
        makeBox(0.58, 0.065, 0.54, cushionMat, cx, 0.45, rz + 0.66, undefined, true);
        makeBox(0.58, 0.42, 0.065, cushionMat, cx, 0.7, rz + 0.91, undefined, true);
        makeBox(0.05, 0.44, 0.05, chromeMat, cx - 0.22, 0.22, rz + 0.66);
        makeBox(0.05, 0.44, 0.05, chromeMat, cx + 0.22, 0.22, rz + 0.66);

        // Ultrabook laptop + tilted screen + open spiral notebook beside laptop
        makeBox(0.42, 0.025, 0.28, chromeMat, cx - 0.14, 0.785, rz + 0.02);
        const screenTilt = new THREE.Mesh(track(new THREE.BoxGeometry(0.41, 0.25, 0.02)), studentScreenMat);
        screenTilt.position.set(cx - 0.14, 0.9, rz - 0.13);
        screenTilt.rotation.x = -0.18;
        scene.add(screenTilt);
        makeBox(0.28, 0.018, 0.34, paperMat, cx + 0.36, 0.78, rz + 0.04);
      }
    }

    // Articulated Seated Scholars Facing Smart Board (-Z) + Compact Clean Seat Pills (No Huge Floating Mugshots)
    const animatedMeshes: Array<{ mesh: THREE.Group; phase: number }> = [];
    let tutorCutoutInstance: StudioAvatarInstance | null = null;
    const previewStudents = EDVOURA_AVATARS.filter((a) => a.id !== 'tutor-edina');
    const deskSeatCoords: Array<[number, number]> = [
      [-3.1, -2.7],
      [3.1, -2.7],
      [-3.1, -0.5],
      [0, -0.5],
      [3.1, -0.5],
      [-3.1, 1.7],
      [0, 1.7],
      [3.1, 1.7],
    ];
    deskSeatCoords.forEach(([sx, sz], idx) => {
      const av = previewStudents[idx % previewStudents.length];
      if (!av) return;
      const studentMesh = buildClassroomPersonMesh(track, {
        shirtHex: av.shirtColor,
        hairHex: av.hairColor,
        styleVariant: idx,
      });
      studentMesh.position.set(sx, 0.06, sz + 0.56);
      studentMesh.rotation.y = Math.PI;
      scene.add(studentMesh);
      animatedMeshes.push({ mesh: studentMesh, phase: idx * 0.9 });

      const cleanFirst = av.label.split(' ')[0] || 'Scholar';
      const { sprite, tex, spriteMat } = createClassroomAvatarSprite({
        name: cleanFirst,
        sublabel: 'LIVE DESK',
        portraitSrc: av.src,
      });
      track(tex);
      track(spriteMat);
      sprite.position.set(sx, 1.54, sz + 0.56);
      scene.add(sprite);
    });

    // Tutor Edina Standing Unobstructed at Stage Left-Front beside Presenter Podium
    tutorCutoutInstance = createStudioAvatarCharacter({
      name: 'Tutor Edina',
      sublabel: 'FACULTY GUIDE',
      portraitSrc: TUTOR_EDINA_AVATAR.src,
      accentColor: '#F5C518',
      isTutor: true,
      scale: 1.28,
    });
    tutorCutoutInstance.group.position.set(-1.55, 0.14, -4.55);
    scene.add(tutorCutoutInstance.group);
    disposables.push(tutorCutoutInstance);

    // Subtle Golden Stage Disc beneath Tutor Edina
    const tutorRing = new THREE.Mesh(
      track(new THREE.RingGeometry(0.46, 0.54, 32)),
      track(new THREE.MeshBasicMaterial({ color: '#F5C518', transparent: true, opacity: 0.55, side: THREE.DoubleSide })),
    );
    tutorRing.rotation.x = -Math.PI / 2;
    tutorRing.position.set(-1.55, 0.015, -4.55);
    scene.add(tutorRing);

    // Real Recessed Open Oak Bookcases + Colorful Varied Textbooks + Planters (Hotspot: 'library')
    const bookColors = ['#ef4444', '#f5c518', '#15803d', '#1d4ed8', '#7e22ce', '#0ea5e9', '#ea580c'];
    const bookMats = bookColors.map((c) => track(new THREE.MeshStandardMaterial({ color: c, roughness: 0.65 })));
    const leafMat = track(new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.6 }));
    const potMat = track(new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35 }));
    for (const bz of [-3.6, 0.6, 4.4]) {
      // Hollow bookcase cabinet (back panel + top/bottom + stiles + 4 recessed shelves)
      makeBox(0.06, 2.3, 2.4, darkOakMat, -5.78, 1.15, bz, 'library');
      makeBox(0.55, 0.08, 2.4, oakMat, -5.52, 2.28, bz, 'library', true);
      makeBox(0.55, 0.1, 2.4, oakMat, -5.52, 0.08, bz, 'library');
      makeBox(0.55, 2.3, 0.08, oakMat, -5.52, 1.15, bz - 1.16, 'library', true);
      makeBox(0.55, 2.3, 0.08, oakMat, -5.52, 1.15, bz + 1.16, 'library', true);
      for (let shelf = 0; shelf < 3; shelf++) {
        const sy = 0.56 + shelf * 0.56;
        makeBox(0.5, 0.05, 2.26, oakMat, -5.52, sy, bz, 'library');
        for (let b = 0; b < 9; b++) {
          const bh = 0.28 + ((shelf + b) % 4) * 0.045;
          const bw = 0.08 + ((b + 1) % 3) * 0.025;
          const book = makeBox(
            0.34,
            bh,
            bw,
            bookMats[(shelf * 3 + b) % bookMats.length],
            -5.5,
            sy + 0.025 + bh / 2,
            bz - 0.92 + b * 0.21,
            'library',
            true,
          );
          if (b === 8 && shelf === 1) book.rotation.x = 0.22;
        }
      }
      // Small ceramic planter on top of bookcase
      const pot = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.1, 0.22, 12)), potMat);
      pot.position.set(-5.5, 2.43, bz + 0.6);
      const foliage = new THREE.Mesh(track(new THREE.DodecahedronGeometry(0.22, 1)), leafMat);
      foliage.position.set(-5.5, 2.66, bz + 0.6);
      scene.add(pot, foliage);
    }

    // Recessed Architectural Sunlit Glass Windows + Mullions on Right Wall
    for (const wz of [-3.2, 0.4, 3.8]) {
      makeBox(0.08, 1.9, 2.6, metalMat, 5.79, 2.02, wz);
      makeBox(0.04, 1.76, 2.46, windowGlassMat, 5.76, 2.02, wz);
      makeBox(0.12, 1.82, 0.06, metalMat, 5.74, 2.02, wz); // Center vertical mullion
      makeBox(0.12, 0.06, 2.52, metalMat, 5.74, 2.02, wz); // Crossbar mullion
      makeBox(0.18, 0.06, 2.68, oakMat, 5.72, 1.07, wz);   // Oak window sill
    }

    // Back Wall Edvoura Crest Display
    makeBox(3.4, 1.6, 0.1, darkNavyMat, 0, 2.0, 6.76);
    makeBox(3.55, 0.12, 0.14, track(new THREE.MeshStandardMaterial({ color: '#f5c518', metalness: 0.5, roughness: 0.3 })), 0, 2.82, 6.76);

    // 360° Smooth Look-Around Interaction + Raycasted Classroom Hotspots
    let targetYaw = -0.04;
    let targetPitch = -0.11;
    let curYaw = -0.04;
    let curPitch = -0.11;
    let dragging = false;
    let userPausedPan = false;
    let downX = 0;
    let downY = 0;
    let lx = 0;
    let ly = 0;
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    lookYawSetterRef.current = (yaw: number, pitch = -0.04) => {
      userPausedPan = true;
      targetYaw = yaw;
      targetPitch = pitch;
    };

    const pickHotspot = (clientX: number, clientY: number): ClassroomHotspot | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hotspotMeshes, false);
      const h = hits[0]?.object?.userData?.hotspot as ClassroomHotspot | undefined;
      return h ?? null;
    };

    const onDown = (e: PointerEvent) => {
      dragging = true;
      userPausedPan = true;
      downX = e.clientX;
      downY = e.clientY;
      lx = e.clientX;
      ly = e.clientY;
      renderer.domElement.style.cursor = 'grabbing';
    };
    const onMove = (e: PointerEvent) => {
      if (dragging) {
        targetYaw -= (e.clientX - lx) * 0.0065;
        targetPitch = Math.max(-0.45, Math.min(0.42, targetPitch - (e.clientY - ly) * 0.0045));
        lx = e.clientX;
        ly = e.clientY;
      } else if (e.target === renderer.domElement) {
        const hit = pickHotspot(e.clientX, e.clientY);
        renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
      }
    };
    const onUp = (e: PointerEvent) => {
      if (dragging && Math.hypot(e.clientX - downX, e.clientY - downY) <= 6 && e.target === renderer.domElement) {
        const hit = pickHotspot(e.clientX, e.clientY);
        if (hit) {
          setActiveHotspot(hit);
          if (hit === 'meet') {
            setLessonActive((v) => !v);
          }
        }
      }
      dragging = false;
      renderer.domElement.style.cursor = 'grab';
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    const animate = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.08);
      // Gentle scenic classroom sweep from back view across Smart Board, Tutor Edina & seated students
      if (!dragging && !userPausedPan) {
        targetYaw = -0.04 + Math.sin(clock.elapsedTime * 0.18) * 0.12;
      }
      const damp = 1 - Math.exp(-9 * dt);
      curYaw += (targetYaw - curYaw) * damp;
      curPitch += (targetPitch - curPitch) * damp;

      const lookX = camera.position.x + Math.sin(curYaw) * Math.cos(curPitch) * 6;
      const lookY = camera.position.y + Math.sin(curPitch) * 6;
      const lookZ = camera.position.z - Math.cos(curYaw) * Math.cos(curPitch) * 6;
      camera.lookAt(lookX, lookY, lookZ);
      globeGroup.rotation.y += dt * 0.45;
      vrPodGroup.rotation.y += dt * 0.9;
      vrRing.rotation.z += dt * 0.7;

      const elapsed = clock.elapsedTime;
      secHandPivot.rotation.z = -(elapsed * (Math.PI * 2)) / 60;

      for (const item of animatedMeshes) {
        item.mesh.position.y = 0.06 + Math.sin(elapsed * 2 + item.phase) * 0.008;
        const headPivot = item.mesh.getObjectByName('headPivot');
        if (headPivot) {
          // Subtle attentive glance down to laptop and up toward Tutor Edina / Smartboard
          headPivot.rotation.x = Math.sin(elapsed * 0.9 + item.phase) * 0.09;
          headPivot.rotation.y = Math.cos(elapsed * 0.65 + item.phase) * 0.11;
        }
        const leftArm = item.mesh.getObjectByName('leftArm');
        const rightArm = item.mesh.getObjectByName('rightArm');
        if (leftArm) {
          leftArm.rotation.x = Math.sin(elapsed * 6.2 + item.phase) * 0.045;
        }
        if (rightArm) {
          rightArm.rotation.x = Math.cos(elapsed * 6.5 + item.phase) * 0.045;
        }
      }
      if (tutorCutoutInstance) {
        tutorCutoutInstance.group.position.y = 0.14 + Math.sin(elapsed * 1.8) * 0.018;
        tutorCutoutInstance.faceCamera(camera);
      }

      renderer.render(scene, camera);
      rafId = window.requestAnimationFrame(animate);
    };
    animate();

    return () => {
      disposed = true;
      lookYawSetterRef.current = null;
      window.cancelAnimationFrame(rafId);
      dom.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('resize', onResize);
      for (const d of disposables) d.dispose();
      renderer.dispose();
      if (dom.parentNode === container) container.removeChild(dom);
    };
  }, [complex]);

  const parentSignupHref = activeGrade
    ? `/signup?role=parent&grade=${activeGrade.gradeNumber}`
    : '/signup?role=parent';
  const studentSignupHref = activeGrade
    ? `/signup?role=student&grade=${activeGrade.gradeNumber}`
    : '/signup?role=student';
  const portalHref = activeGrade ? getGradeDestinationRoute(activeGrade.gradeNumber) : '/login';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${complex.name} 360 Classroom Tour`}
      className="fixed inset-0 z-[65] bg-[#dce6e2]"
    >
      {/* Full-Viewport Interactive 360° Classroom Canvas */}
      <div ref={containerRef} className="absolute inset-0" />

      {/* Top Left Return Pill + 360° Hint (flush cleanly near top edge) */}
      <div className="fixed top-3.5 left-4 right-4 sm:right-auto z-20 flex flex-wrap items-center gap-2 pointer-events-none">
        <button
          type="button"
          onClick={() => {
            stopGuidanceAudio();
            onClose();
          }}
          className="pointer-events-auto inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#0A1628] text-[#F5C518] text-xs font-extrabold border border-[#F5C518]/40 shadow-lg hover:bg-[#1B3461] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          {backLabel}
        </button>
        <Link
          href="/"
          onClick={() => stopGuidanceAudio()}
          className="pointer-events-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white text-[#0A1628] text-xs font-extrabold border border-[#0A1628]/20 shadow-md hover:bg-[#F5C518] transition-colors"
        >
          Home
        </Link>
        <button
          type="button"
          onClick={() => setInfoCardOpen((v) => !v)}
          className="pointer-events-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white text-[#0A1628] text-xs font-extrabold border border-[#0A1628]/20 shadow-md hover:bg-[#F5C518] cursor-pointer transition-colors"
        >
          {infoCardOpen ? 'Hide Grade Panel' : 'Show Grade Info'}
        </button>
        <span className="hidden lg:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/94 text-[#0A1628] text-[11px] font-bold border border-[#0A1628]/15 shadow-md">
          <Compass className="w-3.5 h-3.5 text-[#1D4ED8]" />
          Preview Tour · Drag to look around classroom, avatars &amp; bookshelves
        </span>
      </div>

      {/* Mobile-First Bottom Action Bar (leaves full 3D classroom completely unobstructed) */}
      {!infoCardOpen && (
        <div className="fixed bottom-4 left-3 right-20 z-20 flex md:hidden items-center justify-between gap-2 rounded-2xl border-2 border-[#0A1628] bg-white/97 p-2.5 shadow-[4px_4px_0_0_#0A1628]">
          <button
            type="button"
            onClick={() => {
              if (edinaMuted || !edinaSpeaking) {
                playEdinaWelcome();
              } else {
                stopGuidanceAudio();
                setEdinaSpeaking(false);
                setEdinaMuted(true);
              }
            }}
            className="inline-flex items-center gap-2 min-w-0 text-left cursor-pointer"
          >
            <img
              src={TUTOR_EDINA_AVATAR.src}
              alt="Tutor Edina"
              className="w-9 h-9 rounded-full object-cover object-top border-2 border-[#F5C518] shrink-0"
            />
            <span className="min-w-0">
              <span className="block text-[10px] font-black uppercase tracking-wider text-[#B8860B] truncate">
                Tutor Edina
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0A1628]">
                {edinaMuted ? <VolumeX className="w-3 h-3 text-rose-600" /> : <Volume2 className="w-3 h-3 text-emerald-700" />}
                {edinaSpeaking && !edinaMuted ? 'Speaking...' : 'Hear Welcome'}
              </span>
            </span>
          </button>

          <Link
            href={parentSignupHref}
            onClick={() => stopGuidanceAudio()}
            className="inline-flex items-center gap-1 px-3.5 py-2.5 rounded-xl bg-[#F5C518] border-2 border-[#0A1628] text-[11px] font-heading font-black text-[#0A1628] shrink-0 uppercase tracking-wider"
          >
            Sign Up →
          </Link>
        </div>
      )}

      {/* Tutor Edina's <30s Welcome & Quick-Enrollment Guide Card (Desktop Bottom-Left) */}
      {edinaCardOpen && (
        <div className="hidden md:flex fixed bottom-4 left-4 z-20 w-[370px] rounded-2xl border-2 border-[#0A1628] bg-white/97 p-3.5 shadow-[6px_6px_0_0_#0A1628] flex-col gap-2.5">
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-center gap-2.5">
              <div className="relative w-11 h-11 rounded-full overflow-hidden border-2 border-[#F5C518] shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={TUTOR_EDINA_AVATAR.src}
                  alt="Tutor Edina"
                  className="w-full h-full object-cover object-top"
                />
                {edinaSpeaking && !edinaMuted && (
                  <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-[#22C55E] border-2 border-white animate-pulse" />
                )}
              </div>
              <div>
                <span className="inline-flex items-center gap-1.5 text-[10px] font-heading font-black uppercase tracking-wider text-[#B8860B]">
                  Tutor Edina · School Welcome (22s)
                </span>
                <p className="text-xs font-extrabold text-[#0A1628]">
                  Welcome to {activeGrade ? `Grade ${activeGrade.gradeNumber} (${activeGrade.gemstoneName})` : complex.shortLabel}!
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                stopGuidanceAudio();
                setEdinaSpeaking(false);
                setEdinaCardOpen(false);
              }}
              aria-label="Close Tutor Edina welcome card"
              className="w-7 h-7 rounded-full hover:bg-slate-100 flex items-center justify-center text-[#0A1628]/70 cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <p className="text-[11px] text-[#334155] leading-relaxed">
            &ldquo;Inside Edvoura, learners get live Google Meet teachers, 3D VR Science &amp; MathMotion labs, LexiCore books, and Pod quizzes. Ready to begin? Click <strong>Sign Up Free</strong> below!&rdquo;
          </p>

          <div className="flex items-center justify-between gap-2 pt-0.5">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={playEdinaWelcome}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FAF7F0] border border-[#0A1628]/20 text-[11px] font-bold text-[#0A1628] hover:bg-[#F5C518]/30 cursor-pointer"
              >
                <Play className="w-3 h-3" />
                {edinaSpeaking ? 'Replay' : 'Listen'}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (edinaMuted) {
                    playEdinaWelcome();
                  } else {
                    stopGuidanceAudio();
                    setEdinaSpeaking(false);
                    setEdinaMuted(true);
                  }
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FAF7F0] border border-[#0A1628]/20 text-[11px] font-bold text-[#0A1628] hover:bg-slate-100 cursor-pointer"
              >
                {edinaMuted ? <VolumeX className="w-3 h-3 text-rose-600" /> : <Volume2 className="w-3 h-3 text-emerald-700" />}
                {edinaMuted ? 'Muted' : 'Mute'}
              </button>
            </div>

            <Link
              href={parentSignupHref}
              onClick={() => stopGuidanceAudio()}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#F5C518] border border-[#0A1628] text-[11px] font-heading font-black text-[#0A1628] hover:brightness-105"
            >
              Sign Up Free →
            </Link>
          </div>
        </div>
      )}

      {/* Crisp Unblurred Side Action Panel (Collapsible via × or Hide Grade Panel without exiting classroom) */}
      <div
        className={`${
          infoCardOpen ? 'flex' : 'hidden'
        } flex-col fixed bottom-4 right-4 left-4 md:left-auto md:top-16 md:bottom-auto md:w-[380px] max-h-[62vh] md:max-h-[calc(100vh-84px)] overflow-y-auto z-20 rounded-3xl bg-[#F8F6F1]/97 border-2 border-[#0A1628] p-5 shadow-[8px_8px_0_0_#0A1628] space-y-3.5`}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider text-white"
              style={{ backgroundColor: activeGrade ? activeGrade.accentColor : complex.accentColor }}
            >
              <GraduationCap className="w-3 h-3" />
              {complex.wingBadge}
            </span>
            <h2
              style={{ fontFamily: 'var(--font-editorial), Georgia, serif' }}
              className="text-xl sm:text-2xl font-bold text-[#0A1628] mt-1.5 leading-tight"
            >
              {activeGrade
                ? `Grade ${activeGrade.gradeNumber} · ${activeGrade.gemstoneName}`
                : complex.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setInfoCardOpen(false)}
            aria-label="Hide class info panel"
            title="Hide panel to view full classroom"
            className="w-8 h-8 rounded-full bg-white border border-[#0A1628]/20 flex items-center justify-center text-[#0A1628] hover:bg-[#F5C518] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs sm:text-sm text-[#334155] leading-relaxed">
          {activeGrade ? `${activeGrade.tagline} (${activeGrade.ageRange})` : complex.summary}
        </p>

        {/* Interactive Classroom Hotspots Bar */}
        <div className="rounded-2xl bg-white/90 border border-[#0A1628]/12 p-2.5 space-y-2">
          <p className="text-[10px] font-black uppercase tracking-wider text-[#475569]">
            Inspect Vital Classroom Technology (3D or Below)
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => {
                setActiveHotspot('meet');
                setLessonActive((v) => !v);
                lookYawSetterRef.current?.(-0.04, -0.02);
              }}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold border inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                lessonActive || activeHotspot === 'meet'
                  ? 'bg-[#0B1528] text-[#F5C518] border-[#0B1528]'
                  : 'bg-[#F8F6F1] text-[#0A1628] border-[#0A1628]/15 hover:border-[#0A1628]'
              }`}
            >
              <Video className="w-3.5 h-3.5" />
              {lessonActive ? 'Meet Overview' : 'Google Meet Demo'}
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveHotspot('vr_games');
                lookYawSetterRef.current?.(0.42, -0.04);
              }}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold border inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                activeHotspot === 'vr_games'
                  ? 'bg-[#0284C7] text-white border-[#0284C7]'
                  : 'bg-[#F8F6F1] text-[#0A1628] border-[#0A1628]/15 hover:border-[#0A1628]'
              }`}
            >
              <Glasses className="w-3.5 h-3.5" />
              3D VR &amp; Games
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveHotspot('library');
                lookYawSetterRef.current?.(-0.72, -0.05);
              }}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold border inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                activeHotspot === 'library'
                  ? 'bg-[#0A1628] text-[#F5C518] border-[#0A1628]'
                  : 'bg-[#F8F6F1] text-[#0A1628] border-[#0A1628]/15 hover:border-[#0A1628]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              Books &amp; LexiCore
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveHotspot('desk');
                lookYawSetterRef.current?.(-0.22, -0.06);
              }}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold border inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                activeHotspot === 'desk'
                  ? 'bg-[#F5C518] text-[#0A1628] border-[#0A1628]'
                  : 'bg-[#F8F6F1] text-[#0A1628] border-[#0A1628]/15 hover:border-[#0A1628]'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              Faculty Desk
            </button>
          </div>

          {activeHotspot === 'meet' && (
            <div className="p-2.5 rounded-xl bg-[#0B1528] text-white text-xs space-y-1.5">
              <strong className="block text-[#F5C518]">
                {lessonActive ? 'Live Google Meet / WebRTC Class Preview Active' : 'Interactive Google Meet & WebRTC Smart Display'}
              </strong>
              <p className="text-[11px] text-white/85">
                Every Edvoura lesson runs over HD Google Meet &amp; integrated WebRTC live classrooms with interactive digital whiteboards, co-annotation, and recordings — no chalkboards needed.
              </p>
              <Link href="/dash/student/live" className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#38BDF8] hover:underline">
                Preview Live Classroom Suite →
              </Link>
            </div>
          )}

          {activeHotspot === 'vr_games' && (
            <div className="p-2.5 rounded-xl bg-[#EFF6FF] border border-[#0284C7]/30 text-xs space-y-1.5">
              <strong className="block text-[#0A1628]">3D Virtual Labs, MathMotion™ &amp; Multiplayer Games</strong>
              <p className="text-[11px] text-[#334155]">
                Look right at the glowing kiosk to inspect hands-on 3D Science/Anatomy labs, MathMotion proofs, Coding Studio, and multiplayer quiz competitions.
              </p>
              <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
                <Link href="/dash/student/3d-lab" className="text-[11px] font-extrabold text-[#0284C7] hover:underline">
                  3D &amp; VR Lab →
                </Link>
                <Link href="/dash/student/games" className="text-[11px] font-extrabold text-[#7E22CE] hover:underline">
                  Games Arena →
                </Link>
                <Link href="/math-studio" className="text-[11px] font-extrabold text-[#0A1628] hover:underline">
                  MathMotion™ →
                </Link>
              </div>
            </div>
          )}

          {activeHotspot === 'library' && (
            <div className="p-2.5 rounded-xl bg-[#EEF2FF] border border-[#4F46E5]/25 text-xs space-y-1.5">
              <strong className="block text-[#0A1628]">Classroom Bookshelf, Storybooks &amp; LexiCore™ Atlas</strong>
              <p className="text-[11px] text-[#334155]">
                Explore 7,298 illustrated vocabulary words, read-aloud storybooks, and 1,860+ K–12 &amp; Exam Prep modules.
              </p>
              <div className="flex items-center gap-2.5 pt-0.5">
                <Link href="/vocabulary" className="text-[11px] font-extrabold text-[#1D4ED8] hover:underline">
                  Open Word Atlas →
                </Link>
                <Link href="/dash/student/library" className="text-[11px] font-extrabold text-[#0F766E] hover:underline">
                  Storybook Library →
                </Link>
              </div>
            </div>
          )}

          {activeHotspot === 'desk' && (
            <div className="p-2.5 rounded-xl bg-[#FEF9C3] border border-[#0A1628]/20 text-xs space-y-1.5">
              <strong className="block text-[#0A1628]">Directed by Akinola Olujobi · Taught by Richard Omoniyi &amp; 3plef</strong>
              <p className="text-[11px] text-[#334155]">
                1-on-1 &amp; Group coaching options from $20/session with live diagnostic feedback for parents.
              </p>
              <div className="flex items-center gap-2 pt-0.5">
                <Link href="/contact" className="text-[11px] font-extrabold text-[#0A1628] underline">
                  Request Trial Consultation →
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Vital Edvoura Classroom Tools (Preview Info & Public Demo Labs) */}
        <div className="rounded-2xl bg-[#0A1628] text-white p-3 space-y-2 border border-[#0A1628]">
          <p className="text-[10px] font-black uppercase tracking-wider text-[#F5C518]">
            Inside Every Edvoura Classroom (No Chalkboards — Live Tech)
          </p>
          <div className="grid grid-cols-2 gap-1.5 text-[11px]">
            <Link
              href={parentSignupHref}
              className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 font-bold text-white transition-colors"
            >
              <MonitorPlay className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
              <span>Google Meet Classes</span>
            </Link>
            <Link
              href="/roadmap"
              className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 font-bold text-white transition-colors"
            >
              <Glasses className="w-3.5 h-3.5 text-[#F5C518] shrink-0" />
              <span>Grade Skill Roadmap</span>
            </Link>
            <Link
              href="/vocabulary"
              className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 font-bold text-white transition-colors"
            >
              <Gamepad2 className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" />
              <span>Word &amp; Quiz Atlas</span>
            </Link>
            <Link
              href="/anatomy-lab"
              className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 font-bold text-white transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#C084FC] shrink-0" />
              <span>Anatomy &amp; MathMotion</span>
            </Link>
          </div>
        </div>

        {/* Class Rooms Selector inside Multi-Grade Complexes (Elementary 1-6, Junior 7-9, Senior 10-12) */}
        {complexGrades.length > 0 && (
          <div>
            <p className="text-[10px] font-black uppercase tracking-wider text-[#475569] mb-2">
              Select Classroom Inside This Building
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {complexGrades.map((g) => {
                const isSel = activeGrade?.id === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setActiveGradeNum(g.gradeNumber)}
                    className={`px-2.5 py-2 rounded-xl border text-left text-xs font-extrabold transition-all cursor-pointer ${
                      isSel
                        ? 'bg-[#0A1628] text-[#F5C518] border-[#0A1628]'
                        : 'bg-white text-[#0A1628] border-[#0A1628]/15 hover:border-[#0A1628]'
                    }`}
                  >
                    Grade {g.gradeNumber} · {g.gemstoneName}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Faculty Roster inside Staff Quarters */}
        {complex.id === 'staff-quarters' && (
          <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
            <p className="text-[10px] font-black uppercase tracking-wider text-[#475569]">
              School Tutors ({CAMPUS_FACULTY.length})
            </p>
            {CAMPUS_FACULTY.map((t) => (
              <div key={t.id} className="p-2.5 rounded-xl bg-white border border-[#0A1628]/12 text-xs">
                <strong className="block text-[#0A1628]">{t.name}</strong>
                <span className="text-[11px] text-[#475569]">{t.title} · {t.subjects.join(', ')}</span>
              </div>
            ))}
          </div>
        )}

        {/* Subjects / Tracks Preview */}
        {activeGrade ? (
          <div className="flex flex-wrap gap-1.5">
            {activeGrade.subjects.map((subj) => (
              <span
                key={subj}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#0A1628]/12 text-[11px] font-bold text-[#0A1628]"
              >
                <BookOpen className="w-3 h-3 text-[#1D4ED8]" />
                {subj}
              </span>
            ))}
          </div>
        ) : (
          complex.id !== 'staff-quarters' && (
            <div className="flex flex-wrap gap-1.5">
              {complex.tracks.map((tr) => (
                <span
                  key={tr}
                  className="px-2.5 py-1 rounded-lg bg-white border border-[#0A1628]/12 text-[11px] font-bold text-[#0A1628]"
                >
                  {tr}
                </span>
              ))}
            </div>
          )
        )}

        {/* Conversion & Sign-In Pathways (Direct Parent & Student Onboarding) */}
        <div className="space-y-2 pt-2 border-t border-[#0A1628]/12">
          <Link
            href={parentSignupHref}
            className="w-full inline-flex items-center justify-between gap-2 px-4 py-3.5 rounded-xl bg-[#F5C518] text-[#0A1628] font-heading font-black text-xs uppercase tracking-wider border-2 border-[#0A1628] shadow-[3px_3px_0_0_#0A1628] hover:brightness-105 transition-all"
          >
            <span className="inline-flex items-center gap-1.5">
              <Users className="w-4 h-4 shrink-0" />
              Enroll Child in {activeGrade ? `Grade ${activeGrade.gradeNumber}` : 'Edvoura'} (Parent Sign Up)
            </span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </Link>
          <div className="grid grid-cols-2 gap-2">
            <Link
              href={studentSignupHref}
              className="inline-flex items-center justify-center px-3 py-2.5 rounded-xl bg-[#0A1628] text-white font-bold text-xs hover:bg-[#1B3461]"
            >
              Student Sign Up
            </Link>
            <Link
              href={portalHref}
              className="inline-flex items-center justify-center px-3 py-2.5 rounded-xl bg-white text-[#0A1628] font-bold text-xs border border-[#0A1628]/25 hover:border-[#0A1628]"
            >
              Already Enrolled? Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
