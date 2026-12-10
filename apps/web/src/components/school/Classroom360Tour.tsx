'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import * as THREE from 'three';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Compass,
  GraduationCap,
  Users,
  X,
} from 'lucide-react';
import {
  CAMPUS_FACULTY,
  SCHOOL_GRADES,
  getGradeDestinationRoute,
  type CampusComplex,
  type GradeBuilding,
} from '@/lib/school/grades';

interface Classroom360TourProps {
  complex: CampusComplex;
  initialGradeNumber?: number;
  onClose: () => void;
}

type ClassroomHotspot = 'board' | 'library' | 'desk';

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

function drawChalkboardCanvas(
  canvas: HTMLCanvasElement,
  heading: string,
  subheading: string,
  bullets: string[],
  accentColor: string,
  footerText = 'EDVOURA LEARNING HUB · CLICK CHALKBOARD TO TOGGLE MINI-LESSON',
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Classic deep green chalkboard
  ctx.fillStyle = '#14382A';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle chalk dust texture border
  ctx.strokeStyle = '#9A6B3F';
  ctx.lineWidth = 18;
  ctx.strokeRect(9, 9, canvas.width - 18, canvas.height - 18);

  // Header strip
  ctx.fillStyle = accentColor;
  ctx.fillRect(36, 36, 12, 68);

  ctx.fillStyle = '#F5C518';
  ctx.font = '800 30px system-ui, sans-serif';
  ctx.fillText(heading.slice(0, 44), 64, 70);

  ctx.fillStyle = '#E2E8F0';
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillText(subheading.slice(0, 62), 64, 102);

  // Divider line
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(42, 130);
  ctx.lineTo(canvas.width - 42, 130);
  ctx.stroke();

  // Chalkboard bullets
  ctx.font = '600 20px system-ui, sans-serif';
  bullets.slice(0, 5).forEach((line, idx) => {
    ctx.fillStyle = '#F5C518';
    ctx.fillText('•', 52, 178 + idx * 44);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillText(line.slice(0, 62), 80, 178 + idx * 44);
  });

  ctx.fillStyle = 'rgba(245,197,24,0.88)';
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillText(footerText, 48, canvas.height - 36);
}

export default function Classroom360Tour({
  complex,
  initialGradeNumber,
  onClose,
}: Classroom360TourProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const boardCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const boardTextureRef = useRef<THREE.CanvasTexture | null>(null);
  const lookYawSetterRef = useRef<((yaw: number, pitch?: number) => void) | null>(null);

  const [lessonActive, setLessonActive] = useState(false);
  const [activeHotspot, setActiveHotspot] = useState<ClassroomHotspot | null>(null);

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

  // Sync Escape key
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Repaint front chalkboard dynamically when grade/class or Live Mini-Lesson mode changes
  useEffect(() => {
    const canvas = boardCanvasRef.current;
    const tex = boardTextureRef.current;
    if (!canvas || !tex) return;

    if (lessonActive) {
      if (complex.id === 'staff-quarters') {
        drawChalkboardCanvas(
          canvas,
          'LIVE SESSION · AKINOLA OLUJOBI',
          '1-on-1 Mastery Blueprint · Grades 1–12, IGCSE, WAEC & Adult',
          [
            'Step 1: Diagnostic check (5 mins) to spot gaps fast',
            'Step 2: Visual worked example on live whiteboard',
            'Step 3: Guided practice problem + instant hints',
            'Step 4: Post-class summary card sent to Parent Portal',
            'Sessions from $20 · Flexible scheduling',
          ],
          '#F5C518',
          'LIVE MINI-LESSON ACTIVE · CLICK BOARD TO RETURN TO OVERVIEW',
        );
      } else if (activeGrade && activeGrade.gradeNumber <= 3) {
        drawChalkboardCanvas(
          canvas,
          `MINI-LESSON · GRADE ${activeGrade.gradeNumber} (${activeGrade.gemstoneName})`,
          'Visual Phonics & Fraction Discovery',
          [
            'Warm-Up: Blend sounds "br-ight" -> bright star!',
            'Visual Sum: 1/4 pizza + 2/4 pizza = 3/4 shared',
            'Think Question: How much is left for whole 4/4? (1/4!)',
            'Sticker Reward: Complete 3 problems -> +10 Gems',
          ],
          activeGrade.accentColor,
          'LIVE MINI-LESSON ACTIVE · CLICK BOARD TO RETURN TO SYLLABUS',
        );
      } else if (activeGrade && activeGrade.gradeNumber <= 9) {
        drawChalkboardCanvas(
          canvas,
          `MINI-LESSON · GRADE ${activeGrade.gradeNumber} (${activeGrade.gemstoneName})`,
          'MathMotion™ Worked Linear & Geometry Proof',
          [
            'Solve: 3(x + 4) = 27  -->  Divide both sides by 3',
            'x + 4 = 9  -->  Subtract 4  -->  x = 5',
            'Geometry Check: Area = 1/2 x base (8cm) x height (6cm) = 24 cm2',
            '1-on-1 Coaching Available with Akinola Olujobi ($20)',
          ],
          activeGrade.accentColor,
          'LIVE MINI-LESSON ACTIVE · CLICK BOARD TO RETURN TO SYLLABUS',
        );
      } else {
        drawChalkboardCanvas(
          canvas,
          `LIVE DRILL · ${activeGrade ? `GRADE ${activeGrade.gradeNumber}` : complex.shortLabel}`,
          'Exam Technique & Timed Past-Paper Breakdown',
          [
            'Worked Formula: v = u + at  |  f(x) = x^2 - 5x + 6 = (x-2)(x-3)',
            'Exam Strategy: Underline command verbs (Compare, Derive)',
            'Timing Rule: 1.5 mins per mark + 5-min final audit',
            'Book a 1-on-1 Mock Review with Akinola Olujobi ($20/session)',
          ],
          activeGrade ? activeGrade.accentColor : complex.accentColor,
          'LIVE MINI-LESSON ACTIVE · CLICK BOARD TO RETURN TO OVERVIEW',
        );
      }
      tex.needsUpdate = true;
      return;
    }

    if (activeGrade) {
      drawChalkboardCanvas(
        canvas,
        `GRADE ${activeGrade.gradeNumber} · ${activeGrade.gemstoneName.toUpperCase()}`,
        `${activeGrade.wing} Wing · ${activeGrade.ageRange} — ${activeGrade.tagline}`,
        activeGrade.subjects.map((s) => `Core Focus: ${s}`),
        activeGrade.accentColor,
      );
    } else if (complex.id === 'staff-quarters') {
      const lead = CAMPUS_FACULTY[0];
      drawChalkboardCanvas(
        canvas,
        'STAFF QUARTERS & FACULTY HALL',
        complex.wingBadge,
        [
          `Lead Educator: ${lead?.name ?? 'Akinola Olujobi'}`,
          `Departments: ${lead?.subjects.join(' · ') ?? 'Grades 1–12 & Exam Prep'}`,
          'Tracks: IGCSE · TOEFL · WAEC · NECO · JAMB',
          'Continuing Study: Adult Literacy & Career Prep',
          'Tutor Careers Open — Apply via Contact Page',
        ],
        complex.accentColor,
      );
    } else {
      drawChalkboardCanvas(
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
    container.appendChild(renderer.domElement);

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(d: T): T => {
      disposables.push(d);
      return d;
    };

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#dfe8e4');

    // Camera stands inside classroom looking around 360°
    const camera = new THREE.PerspectiveCamera(width < 768 ? 72 : 62, width / height, 0.1, 80);
    camera.position.set(0, 1.65, 3.8);

    // Warm sunlit lighting matching Classroom Interior aesthetic
    const hemi = new THREE.HemisphereLight(0xfffbeb, 0x8b6b4a, 1.25);
    scene.add(hemi);
    const sunBeam = new THREE.DirectionalLight(0xfff2cc, 1.75);
    sunBeam.position.set(6, 5, 2);
    scene.add(sunBeam);
    const fillLight = new THREE.DirectionalLight(0xe0f2fe, 0.55);
    fillLight.position.set(-5, 3, -4);
    scene.add(fillLight);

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

    // Front Interactive Chalkboard (Hotspot: 'board')
    const bCanvas = document.createElement('canvas');
    bCanvas.width = 1024;
    bCanvas.height = 440;
    boardCanvasRef.current = bCanvas;
    if (activeGrade) {
      drawChalkboardCanvas(
        bCanvas,
        `GRADE ${activeGrade.gradeNumber} · ${activeGrade.gemstoneName.toUpperCase()}`,
        `${activeGrade.wing} Wing · ${activeGrade.ageRange} — ${activeGrade.tagline}`,
        activeGrade.subjects.map((s) => `Core Focus: ${s}`),
        activeGrade.accentColor,
      );
    } else if (complex.id === 'staff-quarters') {
      drawChalkboardCanvas(
        bCanvas,
        'STAFF QUARTERS & FACULTY LOUNGE',
        complex.wingBadge,
        CAMPUS_FACULTY.slice(0, 5).map((t) => `${t.name} — ${t.department}`),
        complex.accentColor,
      );
    } else {
      drawChalkboardCanvas(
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
    const boardPlane = new THREE.Mesh(
      track(new THREE.PlaneGeometry(5.6, 2.25)),
      track(new THREE.MeshBasicMaterial({ map: bTex })),
    );
    boardPlane.position.set(0, 1.9, -6.76);
    boardPlane.userData.hotspot = 'board';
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

    // Student Oak Desks & Chairs (3 columns x 3 rows)
    for (const rz of [-2.4, 0.2, 2.8]) {
      for (const cx of [-3.2, 0, 3.2]) {
        makeBox(1.5, 0.07, 0.82, oakMat, cx, 0.74, rz);
        for (const lx of [-0.65, 0.65]) {
          for (const lz of [-0.32, 0.32]) {
            makeBox(0.06, 0.74, 0.06, metalMat, cx + lx, 0.37, rz + lz);
          }
        }
        makeBox(0.62, 0.06, 0.58, oakMat, cx, 0.44, rz + 0.68);
        makeBox(0.62, 0.46, 0.06, oakMat, cx, 0.69, rz + 0.94);
        makeBox(0.38, 0.03, 0.28, lightPanelMat, cx - 0.1, 0.79, rz);
      }
    }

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
    let targetYaw = 0;
    let targetPitch = -0.05;
    let curYaw = 0;
    let curPitch = -0.05;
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
          if (hit === 'board') {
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
      // Gentle auto-pan until user drags or picks a hotspot
      if (!dragging && !userPausedPan) {
        targetYaw += dt * 0.045;
      }
      const damp = 1 - Math.exp(-10 * dt);
      curYaw += (targetYaw - curYaw) * damp;
      curPitch += (targetPitch - curPitch) * damp;

      const lookX = camera.position.x + Math.sin(curYaw) * Math.cos(curPitch) * 6;
      const lookY = camera.position.y + Math.sin(curPitch) * 6;
      const lookZ = camera.position.z - Math.cos(curYaw) * Math.cos(curPitch) * 6;
      camera.lookAt(lookX, lookY, lookZ);
      globeGroup.rotation.y += dt * 0.45;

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

  const targetPageHref = activeGrade ? `/campus/${activeGrade.id}` : complex.route;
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
          onClick={onClose}
          className="pointer-events-auto inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#0A1628] text-[#F5C518] text-xs font-extrabold border border-[#F5C518]/40 shadow-lg hover:bg-[#1B3461] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to School Grounds
        </button>
        <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/94 text-[#0A1628] text-[11px] font-bold border border-[#0A1628]/15 shadow-md">
          <Compass className="w-3.5 h-3.5 text-[#1D4ED8]" />
          360° Interior · Drag to look · Click Chalkboard, Bookshelf or Globe
        </span>
      </div>

      {/* Crisp Unblurred Side Action Panel */}
      <div className="fixed bottom-4 right-4 left-4 md:left-auto md:top-[84px] md:bottom-auto md:w-[395px] max-h-[55vh] md:max-h-[calc(100vh-110px)] overflow-y-auto z-20 rounded-3xl bg-[#F8F6F1]/97 border-2 border-[#0A1628] p-5 shadow-[8px_8px_0_0_#0A1628] space-y-3.5">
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
            onClick={onClose}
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
            Interactive Room Hotspots (Click in 3D or Below)
          </p>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => {
                setActiveHotspot('board');
                setLessonActive((v) => !v);
                lookYawSetterRef.current?.(0, -0.02);
              }}
              className={`px-2 py-1.5 rounded-xl text-[11px] font-extrabold border transition-all cursor-pointer ${
                lessonActive || activeHotspot === 'board'
                  ? 'bg-[#14382A] text-[#F5C518] border-[#14382A]'
                  : 'bg-[#F8F6F1] text-[#0A1628] border-[#0A1628]/15 hover:border-[#0A1628]'
              }`}
            >
              {lessonActive ? 'Overview' : 'Mini-Lesson'}
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveHotspot('library');
                lookYawSetterRef.current?.(-1.25, -0.05);
              }}
              className={`px-2 py-1.5 rounded-xl text-[11px] font-extrabold border transition-all cursor-pointer ${
                activeHotspot === 'library'
                  ? 'bg-[#0A1628] text-[#F5C518] border-[#0A1628]'
                  : 'bg-[#F8F6F1] text-[#0A1628] border-[#0A1628]/15 hover:border-[#0A1628]'
              }`}
            >
              Library Shelf
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveHotspot('desk');
                lookYawSetterRef.current?.(-0.32, -0.08);
              }}
              className={`px-2 py-1.5 rounded-xl text-[11px] font-extrabold border transition-all cursor-pointer ${
                activeHotspot === 'desk'
                  ? 'bg-[#F5C518] text-[#0A1628] border-[#0A1628]'
                  : 'bg-[#F8F6F1] text-[#0A1628] border-[#0A1628]/15 hover:border-[#0A1628]'
              }`}
            >
              Tutor Desk
            </button>
          </div>

          {activeHotspot === 'board' && (
            <div className="p-2.5 rounded-xl bg-[#14382A] text-white text-xs space-y-1">
              <strong className="block text-[#F5C518]">
                {lessonActive ? 'Live Sample Lesson Shown on Chalkboard' : 'Classroom Syllabus Overview Active'}
              </strong>
              <p className="text-[11px] text-white/85">
                {lessonActive
                  ? 'Look straight ahead at the green chalkboard to inspect a live worked problem from this track.'
                  : 'Click "Mini-Lesson" above or tap the green board directly to preview an interactive worked problem.'}
              </p>
            </div>
          )}

          {activeHotspot === 'library' && (
            <div className="p-2.5 rounded-xl bg-[#EEF2FF] border border-[#4F46E5]/25 text-xs space-y-1.5">
              <strong className="block text-[#0A1628]">Classroom Bookshelf &amp; LexiCore™ Atlas</strong>
              <p className="text-[11px] text-[#334155]">
                Explore 7,298 illustrated vocabulary words and 1,860+ structured K–12 &amp; Exam Prep modules.
              </p>
              <div className="flex items-center gap-2 pt-0.5">
                <Link href="/vocabulary" className="text-[11px] font-extrabold text-[#1D4ED8] hover:underline">
                  Open Word Atlas →
                </Link>
                <Link href="/roadmap" className="text-[11px] font-extrabold text-[#0A1628] hover:underline">
                  Curriculum Matrix →
                </Link>
              </div>
            </div>
          )}

          {activeHotspot === 'desk' && (
            <div className="p-2.5 rounded-xl bg-[#FEF9C3] border border-[#0A1628]/20 text-xs space-y-1.5">
              <strong className="block text-[#0A1628]">Book 1-on-1 Session with Akinola Olujobi</strong>
              <p className="text-[11px] text-[#334155]">
                Lead Educator &amp; Founder · Sessions start at $20/session with live diagnostic feedback for parents.
              </p>
              <div className="flex items-center gap-2 pt-0.5">
                <Link href="/contact" className="text-[11px] font-extrabold text-[#0A1628] underline">
                  Request Trial Consultation →
                </Link>
              </div>
            </div>
          )}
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

        {/* Conversion & Sign-In Pathways */}
        <div className="space-y-2 pt-2 border-t border-[#0A1628]/12">
          <Link
            href={parentSignupHref}
            className="w-full inline-flex items-center justify-between gap-2 px-4 py-3 rounded-xl bg-[#F5C518] text-[#0A1628] font-heading font-black text-xs uppercase tracking-wider border-2 border-[#0A1628] shadow-[3px_3px_0_0_#0A1628]"
          >
            <span className="inline-flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" />
              Parent Sign Up (Auto-Creates Student Dashboard)
            </span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </Link>
          <div className="grid grid-cols-2 gap-2">
            <Link
              href={targetPageHref}
              className="inline-flex items-center justify-center gap-1 px-3 py-2.5 rounded-xl bg-[#0A1628] text-white font-bold text-xs hover:bg-[#1B3461]"
            >
              Building Page
              <ArrowRight className="w-3 h-3" />
            </Link>
            <Link
              href={studentSignupHref}
              className="inline-flex items-center justify-center px-3 py-2.5 rounded-xl bg-white text-[#0A1628] font-bold text-xs border border-[#0A1628]/25 hover:border-[#0A1628]"
            >
              Learner Sign Up
            </Link>
          </div>
          <Link
            href={portalHref}
            className="block text-center text-[11px] font-bold text-[#1D4ED8] hover:underline pt-0.5"
          >
            Already registered? Sign In to Portal →
          </Link>
        </div>
      </div>
    </div>
  );
}
