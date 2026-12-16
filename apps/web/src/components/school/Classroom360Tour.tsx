'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import * as THREE from 'three';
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
import { speakGuidanceText, stopGuidanceAudio } from '@/lib/voice/speak';

interface Classroom360TourProps {
  complex: CampusComplex;
  initialGradeNumber?: number;
  backLabel?: string;
  doorUnlocked?: boolean;
  onClose: () => void;
}

type ClassroomHotspot = 'meet' | 'vr_games' | 'library' | 'desk';

function createWoodFloorTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#9e6b43';
    ctx.fillRect(0, 0, 512, 512);
    const plankH = 32;
    const tones = ['#a57249', '#99673f', '#ad7950', '#92613b'];
    for (let row = 0; row < 16; row++) {
      const y = row * plankH;
      const offset = (row % 2) * 90;
      for (let x = -128; x < 512; x += 180) {
        ctx.fillStyle = tones[(row * 3 + Math.abs(x)) % tones.length];
        ctx.fillRect(x + offset, y + 1, 178, plankH - 2);
        ctx.fillStyle = 'rgba(42,20,6,0.16)';
        ctx.fillRect(x + offset, y, 180, 1.5);
        ctx.fillRect(x + offset, y, 1.5, plankH);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 5);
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
  c.height = 220;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  const paint = (img?: HTMLImageElement) => {
    if (!ctx) return;
    ctx.clearRect(0, 0, 320, 220);
    const cx = 160;
    const cy = 68;
    const r = 50;

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r + 5, 0, Math.PI * 2);
    ctx.fillStyle = opts.isTutor ? '#F5C518' : '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#0A1628';
    ctx.stroke();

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

    ctx.fillStyle = opts.isTutor ? '#0A1628' : '#0A1628';
    ctx.beginPath();
    ctx.roundRect(42, 134, 236, 62, 16);
    ctx.fill();
    ctx.strokeStyle = opts.isTutor ? '#F5C518' : '#38BDF8';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(opts.name.slice(0, 14), 160, 164);

    ctx.fillStyle = opts.isTutor ? '#F5C518' : '#7DD3FC';
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText(opts.sublabel.slice(0, 22), 160, 186);

    tex.needsUpdate = true;
  };

  paint();
  if (typeof window !== 'undefined' && opts.portraitSrc) {
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => paint(img);
    img.src = opts.portraitSrc;
  }

  // depthTest: true prevents distant/close sprites from exploding over the whole camera viewport
  const spriteMat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: true });
  const sprite = new THREE.Sprite(spriteMat);
  sprite.scale.set(0.84, 0.58, 1);
  return { sprite, tex, spriteMat };
}

function buildClassroomPersonMesh(
  track: <T extends { dispose: () => void }>(d: T) => T,
  opts: { shirtHex: string; hairHex: string; portraitSrc: string; isTutor?: boolean },
) {
  const group = new THREE.Group();
  const skinMat = track(new THREE.MeshStandardMaterial({ color: '#B87649', roughness: 0.58 }));
  const hairMat = track(new THREE.MeshStandardMaterial({ color: opts.hairHex, roughness: 0.8 }));
  const shirtMat = track(new THREE.MeshStandardMaterial({ color: opts.shirtHex, roughness: 0.45 }));
  const collarMat = track(new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.5 }));
  const pantsMat = track(new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.72 }));

  const torso = new THREE.Mesh(track(new THREE.CylinderGeometry(0.19, 0.22, 0.52, 14)), shirtMat);
  torso.position.y = opts.isTutor ? 1.04 : 0.78;
  group.add(torso);

  const collar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.16, 0.08, 12)), collarMat);
  collar.position.y = opts.isTutor ? 1.29 : 1.03;
  group.add(collar);

  const head = new THREE.Mesh(track(new THREE.SphereGeometry(0.18, 18, 16)), skinMat);
  head.position.y = opts.isTutor ? 1.48 : 1.22;
  group.add(head);

  const hair = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.195, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56)),
    hairMat,
  );
  hair.position.y = opts.isTutor ? 1.52 : 1.26;
  group.add(hair);

  // Sculpted real-portrait medallion emblem right on front of the avatar so student faces pop from any angle
  const faceTex = track(new THREE.TextureLoader().load(opts.portraitSrc));
  faceTex.colorSpace = THREE.SRGBColorSpace;
  const badgeMat = track(new THREE.MeshBasicMaterial({ map: faceTex, side: THREE.DoubleSide }));
  const portraitDisk = new THREE.Mesh(track(new THREE.CircleGeometry(0.16, 20)), badgeMat);
  portraitDisk.position.set(0, opts.isTutor ? 1.48 : 1.22, 0.185);
  group.add(portraitDisk);

  const leftArm = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.055, 0.28, 6, 10)), shirtMat);
  leftArm.position.set(-0.27, opts.isTutor ? 1.02 : 0.78, 0.04);
  const rightArm = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.055, 0.28, 6, 10)), shirtMat);
  rightArm.position.set(0.27, opts.isTutor ? 1.02 : 0.78, 0.04);
  rightArm.name = 'rightArm';
  group.add(leftArm, rightArm);

  if (opts.isTutor) {
    const legL = new THREE.Mesh(track(new THREE.CylinderGeometry(0.075, 0.07, 0.76, 10)), pantsMat);
    legL.position.set(-0.11, 0.38, 0);
    const legR = new THREE.Mesh(track(new THREE.CylinderGeometry(0.075, 0.07, 0.76, 10)), pantsMat);
    legR.position.set(0.11, 0.38, 0);
    group.add(legL, legR);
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
  const [mobileCardOpen, setMobileCardOpen] = useState(false);
  const playedWelcomeRef = useRef(false);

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
    return `Welcome to Edvoura Learning Hub! Inside ${roomTitle}, your child learns live with real educators over Google Meet, explores interactive 3D VR Science labs, MathMotion proofs, our LexiCore book library, and quiz pods. Ready to begin? Click Enroll Child on the right to sign up now and unlock your personalized dashboard.`;
  }, [activeGrade, complex.shortLabel]);

  const playEdinaWelcome = () => {
    setEdinaMuted(false);
    setEdinaCardOpen(true);
    setEdinaSpeaking(true);
    speakGuidanceText(edinaPitchText, {
      rate: 0.96,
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
        rate: 0.96,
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
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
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
    scene.background = new THREE.Color('#dfe8e4');

    // Camera stands elevated behind back aisle with full unobstructed view of classroom, avatars, board & bookshelves
    const camera = new THREE.PerspectiveCamera(width < 768 ? 68 : 58, width / height, 0.1, 80);
    camera.position.set(1.35, 2.48, 5.45);

    // Bright cheerful daylight ceiling & window lighting (zero dark shadows)
    const hemi = new THREE.HemisphereLight(0xfffdf8, 0xc4a484, 1.55);
    scene.add(hemi);
    const sunBeam = new THREE.DirectionalLight(0xfff8e6, 1.85);
    sunBeam.position.set(5, 6, 4);
    scene.add(sunBeam);
    const fillLight = new THREE.DirectionalLight(0xe0f2fe, 0.95);
    fillLight.position.set(-5, 4, 3);
    scene.add(fillLight);
    const ceilingLightMid = new THREE.PointLight(0xfffdf5, 1.4, 24);
    ceilingLightMid.position.set(0, 3.15, 0.5);
    scene.add(ceilingLightMid);
    const ceilingLightFront = new THREE.PointLight(0xfffdf5, 1.25, 20);
    ceilingLightFront.position.set(0, 3.0, -4.2);
    scene.add(ceilingLightFront);

    const wallMat = track(new THREE.MeshStandardMaterial({ color: '#ede7db', roughness: 0.88 }));
    const ceilingMat = track(new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.9 }));
    const floorTex = track(createWoodFloorTexture());
    const floorMat = track(new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.62 }));
    const sunPatchMat = track(new THREE.MeshBasicMaterial({ color: '#fde68a', transparent: true, opacity: 0.28 }));
    const oakMat = track(new THREE.MeshStandardMaterial({ color: '#8b5a2b', roughness: 0.62 }));
    const metalMat = track(new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.4, metalness: 0.5 }));
    const darkNavyMat = track(new THREE.MeshStandardMaterial({ color: '#0a1628', roughness: 0.5 }));
    const globeSeaMat = track(new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.45 }));
    const globeLandMat = track(new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.6 }));
    const windowSkyMat = track(new THREE.MeshBasicMaterial({ color: '#bae6fd' }));
    const lightPanelMat = track(new THREE.MeshBasicMaterial({ color: '#ffffff' }));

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
    ) => {
      const m = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), mat);
      m.position.set(x, y, z);
      if (hotspot) {
        m.userData.hotspot = hotspot;
        hotspotMeshes.push(m);
      }
      scene.add(m);
      return m;
    };

    // Room Shell (12m wide x 3.6m high x 14m deep)
    makeBox(12, 0.1, 14, floorMat, 0, -0.05, 0);
    makeBox(12, 0.1, 14, ceilingMat, 0, 3.65, 0);
    makeBox(12, 3.6, 0.2, wallMat, 0, 1.8, -6.9); // Front board wall
    makeBox(12, 3.6, 0.2, wallMat, 0, 1.8, 6.9);  // Back wall
    makeBox(0.2, 3.6, 14, wallMat, -5.9, 1.8, 0); // Left bookcase wall
    makeBox(0.2, 3.6, 14, wallMat, 5.9, 1.8, 0);  // Right sunlit window wall

    // Sunlight patches across oak floor
    for (const pz of [-3.2, 0.4, 3.8]) {
      const patch = new THREE.Mesh(track(new THREE.PlaneGeometry(3.4, 2.2)), sunPatchMat);
      patch.rotation.x = -Math.PI / 2;
      patch.position.set(2.4, 0.01, pz);
      scene.add(patch);
    }

    // Ceiling fluorescent light panels
    for (const lz of [-4, 0, 4]) {
      for (const lx of [-2.8, 2.8]) {
        makeBox(1.5, 0.05, 0.55, lightPanelMat, lx, 3.57, lz);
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
    // Camera bar above Smart Display (Google Meet HD Camera)
    makeBox(0.95, 0.14, 0.18, darkNavyMat, 0, 3.06, -6.74, 'meet');
    makeBox(0.14, 0.08, 0.2, track(new THREE.MeshBasicMaterial({ color: '#22c55e' })), 0, 3.06, -6.72, 'meet');
    const boardPlane = new THREE.Mesh(
      track(new THREE.PlaneGeometry(5.6, 2.25)),
      track(new THREE.MeshBasicMaterial({ map: bTex })),
    );
    boardPlane.position.set(0, 1.9, -6.76);
    boardPlane.userData.hotspot = 'meet';
    hotspotMeshes.push(boardPlane);
    scene.add(boardPlane);

    // Wall Clock above chalkboard + Framed Academic World Poster right + Pinboard left
    const clockFace = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 20)),
      track(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4 })),
    );
    clockFace.rotation.x = Math.PI / 2;
    clockFace.position.set(0, 3.25, -6.76);
    scene.add(clockFace);
    makeBox(2.2, 1.2, 0.08, track(new THREE.MeshStandardMaterial({ color: '#d4a373', roughness: 0.85 })), -4.2, 2.0, -6.76);

    const posterTex = track(createWallPosterTexture('Global Learning', 'EDVOURA CHARTER'));
    const posterMesh = new THREE.Mesh(
      track(new THREE.PlaneGeometry(2.1, 1.4)),
      track(new THREE.MeshBasicMaterial({ map: posterTex })),
    );
    posterMesh.position.set(4.15, 2.0, -6.76);
    scene.add(posterMesh);

    // Teacher Desk + Spinning Globe (Hotspot: 'desk')
    makeBox(2.4, 0.08, 1.0, oakMat, -3.2, 0.78, -5.0, 'desk');
    makeBox(0.9, 0.74, 0.9, oakMat, -3.9, 0.37, -5.0, 'desk');
    makeBox(0.12, 0.74, 0.9, metalMat, -2.1, 0.37, -5.0, 'desk');

    const globeGroup = new THREE.Group();
    globeGroup.position.set(-2.45, 1.1, -5.0);
    const globe = new THREE.Mesh(track(new THREE.SphereGeometry(0.22, 16, 16)), globeSeaMat);
    globe.userData.hotspot = 'desk';
    hotspotMeshes.push(globe);
    const landBand = new THREE.Mesh(track(new THREE.SphereGeometry(0.223, 12, 8, 0.5, 2.2, 0.7, 1.4)), globeLandMat);
    const stand = new THREE.Mesh(track(new THREE.CylinderGeometry(0.03, 0.12, 0.28, 10)), metalMat);
    stand.position.y = -0.18;
    globeGroup.add(globe, landBand, stand);
    scene.add(globeGroup);

    // Interactive 3D VR, Robotics & Games Pod (Front Right, Hotspot: 'vr_games')
    const vrScreenMat = track(
      new THREE.MeshStandardMaterial({ color: '#0284c7', emissive: '#0369a1', emissiveIntensity: 0.7, roughness: 0.2 }),
    );
    const vrHoloMat = track(
      new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.55, wireframe: true }),
    );
    makeBox(2.2, 0.08, 1.0, darkNavyMat, 3.65, 0.78, -4.9, 'vr_games');
    makeBox(0.14, 0.74, 0.86, metalMat, 2.7, 0.37, -4.9, 'vr_games');
    makeBox(0.14, 0.74, 0.86, metalMat, 4.6, 0.37, -4.9, 'vr_games');
    // Curved VR Arcade / Science Dual Displays
    makeBox(0.95, 0.62, 0.06, darkNavyMat, 3.15, 1.18, -5.25, 'vr_games');
    makeBox(0.86, 0.52, 0.07, vrScreenMat, 3.15, 1.18, -5.23, 'vr_games');
    makeBox(0.95, 0.62, 0.06, darkNavyMat, 4.18, 1.18, -5.25, 'vr_games');
    makeBox(0.86, 0.52, 0.07, vrScreenMat, 4.18, 1.18, -5.23, 'vr_games');
    // Floating Rotating Holographic VR Polyhedron & Atom Rings
    const vrPodGroup = new THREE.Group();
    vrPodGroup.position.set(3.65, 1.48, -4.75);
    const vrCore = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.24, 0)), vrHoloMat);
    vrCore.userData.hotspot = 'vr_games';
    hotspotMeshes.push(vrCore);
    const vrRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.34, 0.025, 8, 28)),
      track(new THREE.MeshBasicMaterial({ color: '#f5c518' })),
    );
    vrRing.rotation.x = Math.PI / 3;
    vrPodGroup.add(vrCore, vrRing);
    scene.add(vrPodGroup);

    // Student Oak Desks, Chairs & Open Digital Learning Tablets (placed clearly forward of z = 5.45 camera!)
    const studentScreenMat = track(
      new THREE.MeshStandardMaterial({ color: '#0ea5e9', emissive: '#0284c7', emissiveIntensity: 0.45, roughness: 0.25 }),
    );
    for (const rz of [-2.7, -0.5, 1.7]) {
      for (const cx of [-3.1, 0, 3.1]) {
        makeBox(1.5, 0.07, 0.82, oakMat, cx, 0.74, rz);
        for (const lx of [-0.65, 0.65]) {
          for (const lz of [-0.32, 0.32]) {
            makeBox(0.06, 0.74, 0.06, metalMat, cx + lx, 0.37, rz + lz);
          }
        }
        makeBox(0.62, 0.06, 0.58, oakMat, cx, 0.44, rz + 0.68);
        makeBox(0.62, 0.46, 0.06, oakMat, cx, 0.69, rz + 0.94);
        // Student laptop base + lit screen
        makeBox(0.42, 0.03, 0.28, metalMat, cx, 0.79, rz);
        makeBox(0.4, 0.24, 0.025, studentScreenMat, cx, 0.91, rz - 0.13);
      }
    }

    // Real Student & Educator 3D Avatars Seated in Classroom (Preview Characters)
    const animatedAvatars: Array<{ mesh: THREE.Group; phase: number; isTutor?: boolean }> = [];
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
        portraitSrc: av.src,
      });
      studentMesh.position.set(sx, 0.12, sz + 0.52);
      // Slight inward turn so portraits & faces read nicely from back-right camera too
      studentMesh.rotation.y = sx < 0 ? Math.PI * 0.84 : Math.PI * 1.12;
      scene.add(studentMesh);
      animatedAvatars.push({ mesh: studentMesh, phase: idx * 0.9 });

      const cleanFirst = av.label.split(' ')[0] || 'Scholar';
      const { sprite, tex, spriteMat } = createClassroomAvatarSprite({
        name: cleanFirst,
        sublabel: 'SAMPLE CLASSMATE',
        portraitSrc: av.src,
      });
      track(tex);
      track(spriteMat);
      sprite.position.set(sx, 1.76, sz + 0.52);
      scene.add(sprite);
    });

    // Faculty Tutor Edina standing beside Teacher Desk at the front
    const tutorMesh = buildClassroomPersonMesh(track, {
      shirtHex: TUTOR_EDINA_AVATAR.shirtColor,
      hairHex: TUTOR_EDINA_AVATAR.hairColor,
      portraitSrc: TUTOR_EDINA_AVATAR.src,
      isTutor: true,
    });
    tutorMesh.position.set(-1.35, 0, -4.65);
    scene.add(tutorMesh);
    animatedAvatars.push({ mesh: tutorMesh, phase: 0.2, isTutor: true });

    const {
      sprite: tutorSprite,
      tex: tutorTex,
      spriteMat: tutorSpriteMat,
    } = createClassroomAvatarSprite({
      name: 'Tutor Edina',
      sublabel: 'FACULTY GUIDE',
      portraitSrc: TUTOR_EDINA_AVATAR.src,
      isTutor: true,
    });
    track(tutorTex);
    track(tutorSpriteMat);
    tutorSprite.position.set(-1.35, 2.18, -4.65);
    scene.add(tutorSprite);

    // Left Wall Wooden Bookcases + Colored Textbooks (Hotspot: 'library')
    const bookColors = ['#ef4444', '#f5c518', '#15803d', '#1d4ed8', '#7e22ce'];
    const bookMats = bookColors.map((c) => track(new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 })));
    for (const bz of [-3.6, 0.6, 4.4]) {
      makeBox(0.65, 2.3, 2.4, oakMat, -5.5, 1.15, bz, 'library');
      for (let shelf = 0; shelf < 3; shelf++) {
        for (let b = 0; b < 6; b++) {
          makeBox(
            0.32,
            0.34,
            0.12,
            bookMats[(shelf + b) % bookMats.length],
            -5.36,
            0.58 + shelf * 0.68,
            bz - 0.8 + b * 0.3,
            'library',
          );
        }
      }
    }

    // Right Wall Sunlit Windows
    for (const wz of [-3.2, 0.4, 3.8]) {
      makeBox(0.08, 1.85, 2.5, windowSkyMat, 5.78, 1.95, wz);
      makeBox(0.14, 1.95, 0.1, metalMat, 5.75, 1.95, wz - 1.25);
      makeBox(0.14, 1.95, 0.1, metalMat, 5.75, 1.95, wz + 1.25);
    }

    // Back Wall Edvoura Crest Display
    makeBox(3.4, 1.6, 0.1, darkNavyMat, 0, 2.0, 6.76);
    makeBox(3.55, 0.12, 0.14, track(new THREE.MeshStandardMaterial({ color: '#f5c518' })), 0, 2.82, 6.76);

    // 360° Smooth Look-Around Interaction + Raycasted Classroom Hotspots
    let targetYaw = -0.18;
    let targetPitch = -0.16;
    let curYaw = -0.18;
    let curPitch = -0.16;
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
      // Gentle scenic classroom sweep across front board, students, and bookshelves (never turns into blank wall)
      if (!dragging && !userPausedPan) {
        targetYaw = -0.18 + Math.sin(clock.elapsedTime * 0.22) * 0.22;
      }
      const damp = 1 - Math.exp(-10 * dt);
      curYaw += (targetYaw - curYaw) * damp;
      curPitch += (targetPitch - curPitch) * damp;

      const lookX = camera.position.x + Math.sin(curYaw) * Math.cos(curPitch) * 6;
      const lookY = camera.position.y + Math.sin(curPitch) * 6;
      const lookZ = camera.position.z - Math.cos(curYaw) * Math.cos(curPitch) * 6;
      camera.lookAt(lookX, lookY, lookZ);
      globeGroup.rotation.y += dt * 0.45;
      vrPodGroup.rotation.y += dt * 0.9;
      const elapsed = clock.elapsedTime;
      for (const item of animatedAvatars) {
        const rightArm = item.mesh.getObjectByName('rightArm');
        if (item.isTutor) {
          item.mesh.position.y = Math.sin(elapsed * 1.8) * 0.025;
          if (rightArm) rightArm.rotation.z = -0.35 - Math.sin(elapsed * 2.2) * 0.18;
        } else {
          item.mesh.position.y = 0.12 + Math.sin(elapsed * 2 + item.phase) * 0.015;
          if (rightArm && Math.floor(item.phase * 10) % 3 === 0) {
            rightArm.rotation.z = -1.7 + Math.sin(elapsed * 3 + item.phase) * 0.08;
          }
        }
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

      {/* Top Left Return Pill + 360° Hint */}
      <div className="fixed top-[80px] left-4 right-4 sm:right-auto z-20 flex flex-wrap items-center gap-2 pointer-events-none">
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
          onClick={() => setMobileCardOpen((v) => !v)}
          className="pointer-events-auto md:hidden inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white text-[#0A1628] text-xs font-extrabold border border-[#0A1628]/20 shadow-md"
        >
          {mobileCardOpen ? 'Hide Details' : 'Class Info'}
        </button>
        <span className="hidden lg:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/94 text-[#0A1628] text-[11px] font-bold border border-[#0A1628]/15 shadow-md">
          <Compass className="w-3.5 h-3.5 text-[#1D4ED8]" />
          Preview Tour · Drag to look around classroom, avatars &amp; bookshelves
        </span>
      </div>

      {/* Mobile-First Bottom Action Bar (leaves full 3D classroom completely unobstructed) */}
      {!mobileCardOpen && (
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

      {/* Crisp Unblurred Side Action Panel (Desktop Always Open, Mobile Hidden Unless Expanded via Class Info) */}
      <div
        className={`${
          mobileCardOpen ? 'flex' : 'hidden md:flex'
        } flex-col fixed bottom-4 right-4 left-4 md:left-auto md:top-[84px] md:bottom-auto md:w-[395px] max-h-[62vh] md:max-h-[calc(100vh-110px)] overflow-y-auto z-20 rounded-3xl bg-[#F8F6F1]/97 border-2 border-[#0A1628] p-5 shadow-[8px_8px_0_0_#0A1628] space-y-3.5`}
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
            onClick={() => {
              if (mobileCardOpen) {
                setMobileCardOpen(false);
              } else {
                stopGuidanceAudio();
                onClose();
              }
            }}
            aria-label="Close 360 tour"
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
                lookYawSetterRef.current?.(0, -0.02);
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
                lookYawSetterRef.current?.(0.58, -0.04);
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
                lookYawSetterRef.current?.(-1.25, -0.05);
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
                lookYawSetterRef.current?.(-0.32, -0.08);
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
