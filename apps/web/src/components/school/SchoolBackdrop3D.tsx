'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  CAMPUS_COMPLEXES,
  CAMPUS_FACILITIES,
  SCHOOL_GRADES,
  STUDENT_LAND_PLOTS,
  type CampusComplex,
  type CampusFacility,
  type GradeBuilding,
  type StudentLandPlot,
} from '@/lib/school/grades';

export type CameraAngleId =
  | 'story'
  | 'birdseye'
  | 'drone'
  | 'panorama'
  | 'isometric'
  | 'terrace'
  | 'dollhouse'
  | 'ots'
  | 'eyelevel'
  | 'lowangle';

export interface CameraAngleMeta {
  id: CameraAngleId;
  tier: 'Story' | 'Macro' | 'Campus' | 'Human';
  label: string;
  shortLabel: string;
  fov: number;
  pitchLabel: string;
}

export const CAMERA_ANGLES: CameraAngleMeta[] = [
  { id: 'story', tier: 'Story', label: 'Scroll Story Glide', shortLabel: 'Story', fov: 54, pitchLabel: 'Guided' },
  { id: 'birdseye', tier: 'Macro', label: '1 · Bird’s-Eye 90° Map', shortLabel: '1 · Bird’s-Eye', fov: 60, pitchLabel: '-90°' },
  { id: 'drone', tier: 'Macro', label: '2 · Oblique Drone Hero', shortLabel: '2 · Drone Hero', fov: 72, pitchLabel: '-40°' },
  { id: 'panorama', tier: 'Macro', label: '3 · Perimeter Panorama', shortLabel: '3 · Panorama', fov: 85, pitchLabel: '-10°' },
  { id: 'isometric', tier: 'Campus', label: '4 · Isometric 3/4 View', shortLabel: '4 · Isometric', fov: 45, pitchLabel: '-40°' },
  { id: 'terrace', tier: 'Campus', label: '5 · Courtyard Terrace', shortLabel: '5 · Terrace', fov: 65, pitchLabel: '-30°' },
  { id: 'dollhouse', tier: 'Campus', label: '6 · Dollhouse Cutaway', shortLabel: '6 · Dollhouse', fov: 60, pitchLabel: '-45°' },
  { id: 'ots', tier: 'Human', label: '7 · Third-Person Follow', shortLabel: '7 · Follow OTS', fov: 75, pitchLabel: '-12°' },
  { id: 'eyelevel', tier: 'Human', label: '8 · Pedestrian Eye-Level', shortLabel: '8 · Eye-Level', fov: 80, pitchLabel: '0°' },
  { id: 'lowangle', tier: 'Human', label: '9 · Low-Angle Hero', shortLabel: '9 · Low Hero', fov: 70, pitchLabel: '+25°' },
];

export interface ProjectedWaypoint {
  id: string;
  label: string;
  subtitle: string;
  x: number;
  y: number;
  visible: boolean;
  accentColor: string;
}

export interface SchoolCameraControls {
  zoomBy: (delta: number) => void;
  rotateBy: (yawDelta: number) => void;
  resetView: () => void;
}

export interface SchoolBackdrop3DProps {
  cameraAngle?: CameraAngleId;
  cameraControlRef?: React.MutableRefObject<SchoolCameraControls | null>;
  focusedComplexId?: string | null;
  selectedGradeId?: string | null;
  selectedFacilityId?: string | null;
  selectedPlotId?: string | null;
  forceDusk?: boolean | null;
  autoTour?: boolean;
  isActive?: boolean;
  reducedMotion?: boolean;
  onSelectComplex?: (complex: CampusComplex) => void;
  onSelectGrade?: (grade: GradeBuilding) => void;
  onSelectFacility?: (facility: CampusFacility) => void;
  onSelectPlot?: (plot: StudentLandPlot) => void;
  onProjectWaypoints?: (waypoints: ProjectedWaypoint[]) => void;
  onUserInteract?: () => void;
  onHoverTarget?: (
    target:
      | { kind: 'complex'; complex: CampusComplex; pos: { x: number; y: number } }
      | { kind: 'grade'; grade: GradeBuilding; pos: { x: number; y: number } }
      | { kind: 'facility'; facility: CampusFacility; pos: { x: number; y: number } }
      | { kind: 'plot'; plot: StudentLandPlot; pos: { x: number; y: number } }
      | null,
  ) => void;
  onScrollProgress?: (progress: number) => void;
  onReady?: () => void;
  onWebGLError?: () => void;
}

function createWindowTexture(frameColor = '#1e293b', glassTop = '#7dd3fc', glassBot = '#e0f2fe'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = frameColor;
    ctx.fillRect(0, 0, 256, 256);
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, glassTop);
    grad.addColorStop(1, glassBot);
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 3; col++) {
        const x = 14 + col * 80;
        const y = 16 + row * 122;
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, 66, 98);
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 36, y);
        ctx.lineTo(x, y + 60);
        ctx.closePath();
        ctx.fill();
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createPitchTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    for (let i = 0; i < 10; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#15803d' : '#16a34a';
      ctx.fillRect(i * 51.2, 0, 51.2, 256);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 14, 484, 228);
    ctx.beginPath();
    ctx.moveTo(256, 14);
    ctx.lineTo(256, 242);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(256, 128, 36, 0, Math.PI * 2);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBasketballCourtTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 288;
  const ctx = c.getContext('2d');
  if (ctx) {
    // Rich terracotta-amber acrylic hardwood court
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(0, 0, 512, 288);
    // Subtle wood plank striping
    for (let y = 0; y < 288; y += 16) {
      ctx.fillStyle = (y / 16) % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)';
      ctx.fillRect(0, y, 512, 16);
    }
    // Painted navy keys (left & right)
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(14, 92, 92, 104);
    ctx.fillRect(406, 92, 92, 104);
    // Center court navy disc
    ctx.beginPath();
    ctx.arc(256, 144, 38, 0, Math.PI * 2);
    ctx.fill();
    // Crisp white court markings
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.strokeRect(14, 14, 484, 260);
    ctx.beginPath();
    ctx.moveTo(256, 14);
    ctx.lineTo(256, 274);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(256, 144, 38, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeRect(14, 92, 92, 104);
    ctx.strokeRect(406, 92, 92, 104);
    // Three-point arcs
    ctx.beginPath();
    ctx.arc(46, 144, 102, -Math.PI * 0.44, Math.PI * 0.44);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(466, 144, 102, Math.PI * 0.56, Math.PI * 1.44);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createSignTexture(title: string, subtitle: string, bg: string, fg = '#F8F5EE', accent = '#E2B649'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 112;
  const ctx = c.getContext('2d');
  if (ctx) {
    // Refined Architectural Campus Plaque (Matte Navy-Slate + Brushed Brass Trim)
    const grad = ctx.createLinearGradient(0, 0, 512, 112);
    grad.addColorStop(0, bg);
    grad.addColorStop(0.5, '#16253C');
    grad.addColorStop(1, bg);
    ctx.fillStyle = '#0F1A2B';
    ctx.fillRect(0, 0, 512, 112);
    ctx.fillStyle = grad;
    ctx.fillRect(6, 6, 500, 100);

    // Subtle thin architectural brass rule top & bottom
    ctx.fillStyle = accent;
    ctx.fillRect(14, 8, 484, 4);
    ctx.fillStyle = 'rgba(226, 182, 73, 0.35)';
    ctx.fillRect(14, 100, 484, 3);

    // O(1) proportional text sizing so plaque signs never stall initial render
    const maxTextWidth = 464;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const isEdvouraBrand = /EDVOURA/i.test(title);
    const titleFontFamily = isEdvouraBrand ? '"Baseball Club Solid", "Archivo", sans-serif' : '"Archivo", system-ui, sans-serif';
    const titleWeight = isEdvouraBrand ? '400' : '700';
    ctx.font = `${titleWeight} 26px ${titleFontFamily}`;
    const measuredTitle = ctx.measureText(title).width || 1;
    if (measuredTitle > maxTextWidth) {
      const scaled = Math.max(15, Math.floor((26 * maxTextWidth) / measuredTitle));
      ctx.font = `${titleWeight} ${scaled}px ${titleFontFamily}`;
    }

    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillText(title, 256, 48);
    ctx.fillStyle = fg;
    ctx.fillText(title, 256, 47);

    ctx.font = '700 13px "Archivo", system-ui, sans-serif';
    const measuredSub = ctx.measureText(subtitle).width || 1;
    if (measuredSub > maxTextWidth) {
      const scaledSub = Math.max(10, Math.floor((13 * maxTextWidth) / measuredSub));
      ctx.font = `700 ${scaledSub}px "Archivo", system-ui, sans-serif`;
    }
    ctx.fillStyle = '#E8C563';
    ctx.fillText(subtitle, 256, 79);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 2;
  return tex;
}

function createBrickTexture(base = '#ba4937', mortar = '#d9cbbd'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = mortar;
    ctx.fillRect(0, 0, 256, 256);
    const rows = 12;
    const cols = 6;
    const rowH = 256 / rows;
    const colW = 256 / cols;
    const tones = [base, '#ae4131', '#c45441', '#9f3b2c'];
    for (let r = 0; r < rows; r++) {
      const offset = r % 2 === 1 ? colW * 0.5 : 0;
      for (let col = -1; col <= cols; col++) {
        ctx.fillStyle = tones[(r * 5 + col + 8) % tones.length];
        ctx.fillRect(col * colW + offset + 2, r * rowH + 2, colW - 4, rowH - 3.5);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

function createTerracottaPlasterTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#e38b61';
    ctx.fillRect(0, 0, 256, 256);
    // Architectural panel seam lines & warm stucco stipple
    ctx.strokeStyle = 'rgba(130, 58, 30, 0.16)';
    ctx.lineWidth = 2;
    for (let y = 64; y < 256; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }
    for (let x = 64; x < 256; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 256);
      ctx.stroke();
    }
    for (let i = 0; i < 420; i++) {
      const sx = (i * 73) % 256;
      const sy = (i * 137) % 256;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,245,235,0.09)' : 'rgba(120,48,20,0.07)';
      ctx.fillRect(sx, sy, 3, 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  return tex;
}

function createTimberSlatTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#c97b2c';
    ctx.fillRect(0, 0, 256, 256);
    const slats = 16;
    const w = 256 / slats;
    const shades = ['#d98a36', '#ce7f2f', '#e09545', '#bf7224'];
    for (let i = 0; i < slats; i++) {
      ctx.fillStyle = shades[(i * 3) % shades.length];
      ctx.fillRect(i * w + 1.5, 0, w - 2.5, 256);
      ctx.fillStyle = 'rgba(40,20,5,0.18)';
      ctx.fillRect(i * w, 0, 1.5, 256);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  return tex;
}

function createContactAOTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 14, 64, 64, 62);
    grad.addColorStop(0, 'rgba(10, 22, 40, 0.34)');
    grad.addColorStop(0.55, 'rgba(10, 22, 40, 0.14)');
    grad.addColorStop(1, 'rgba(10, 22, 40, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  return new THREE.CanvasTexture(c);
}

export default function SchoolBackdrop3D({
  cameraAngle = 'story',
  cameraControlRef,
  focusedComplexId = null,
  selectedGradeId = null,
  selectedFacilityId = null,
  selectedPlotId = null,
  forceDusk = null,
  autoTour = true,
  isActive = true,
  reducedMotion = false,
  onSelectComplex,
  onSelectGrade,
  onSelectFacility,
  onSelectPlot,
  onProjectWaypoints,
  onUserInteract,
  onHoverTarget,
  onScrollProgress,
  onReady,
  onWebGLError,
}: SchoolBackdrop3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const angleRef = useRef<CameraAngleId>(cameraAngle);
  const focusedComplexRef = useRef<string | null>(focusedComplexId);
  const selectedGradeRef = useRef<string | null>(selectedGradeId);
  const selectedFacilityRef = useRef<string | null>(selectedFacilityId);
  const selectedPlotRef = useRef<string | null>(selectedPlotId);
  const forceDuskRef = useRef<boolean | null>(forceDusk);
  const autoTourRef = useRef<boolean>(autoTour);
  const isActiveRef = useRef<boolean>(isActive);
  const reducedRef = useRef<boolean>(reducedMotion);
  const syncPlaybackRef = useRef<(() => void) | null>(null);
  const onSelectComplexRef = useRef(onSelectComplex);
  const onSelectGradeRef = useRef(onSelectGrade);
  const onSelectFacilityRef = useRef(onSelectFacility);
  const onSelectPlotRef = useRef(onSelectPlot);
  const onProjectWaypointsRef = useRef(onProjectWaypoints);
  const onUserInteractRef = useRef(onUserInteract);
  const onHoverRef = useRef(onHoverTarget);
  const onScrollProgressRef = useRef(onScrollProgress);
  const onReadyRef = useRef(onReady);
  const onWebGLErrorRef = useRef(onWebGLError);
  const resetOrbitRef = useRef<(() => void) | null>(null);
  const cameraControlCallbackRef = useRef(cameraControlRef);
  useEffect(() => {
    cameraControlCallbackRef.current = cameraControlRef;
  }, [cameraControlRef]);

  useEffect(() => {
    angleRef.current = cameraAngle;
  }, [cameraAngle]);
  useEffect(() => {
    focusedComplexRef.current = focusedComplexId;
    resetOrbitRef.current?.();
  }, [focusedComplexId]);
  useEffect(() => {
    selectedGradeRef.current = selectedGradeId;
  }, [selectedGradeId]);
  useEffect(() => {
    selectedFacilityRef.current = selectedFacilityId;
  }, [selectedFacilityId]);
  useEffect(() => {
    selectedPlotRef.current = selectedPlotId;
  }, [selectedPlotId]);
  useEffect(() => {
    forceDuskRef.current = forceDusk;
  }, [forceDusk]);
  useEffect(() => {
    autoTourRef.current = autoTour;
    if (autoTour) resetOrbitRef.current?.();
  }, [autoTour]);
  useEffect(() => {
    reducedRef.current = reducedMotion;
  }, [reducedMotion]);
  useEffect(() => {
    onSelectComplexRef.current = onSelectComplex;
    onSelectGradeRef.current = onSelectGrade;
    onSelectFacilityRef.current = onSelectFacility;
    onSelectPlotRef.current = onSelectPlot;
    onProjectWaypointsRef.current = onProjectWaypoints;
    onUserInteractRef.current = onUserInteract;
    onHoverRef.current = onHoverTarget;
    onScrollProgressRef.current = onScrollProgress;
    onReadyRef.current = onReady;
    onWebGLErrorRef.current = onWebGLError;
  }, [onSelectComplex, onSelectGrade, onSelectFacility, onSelectPlot, onProjectWaypoints, onUserInteract, onHoverTarget, onScrollProgress, onReady, onWebGLError]);
  useEffect(() => {
    isActiveRef.current = isActive;
    syncPlaybackRef.current?.();
  }, [isActive]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      onWebGLErrorRef.current?.();
      return;
    }

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.0));
    renderer.setSize(width, height);
    renderer.setClearColor('#689ed4', 1);
    renderer.shadowMap.enabled = false;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.opacity = '0';
    renderer.domElement.style.transition = 'opacity 180ms ease-out';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Sky Dome Gradient — Calm Architectural Morning Sky
    const daySkyTop = new THREE.Color('#689ed4');
    const daySkyMid = new THREE.Color('#d2e6f7');
    const daySkyBot = new THREE.Color('#f7f1e3');
    const duskSkyTop = new THREE.Color('#091326');
    const duskSkyMid = new THREE.Color('#1d2b4f');
    const duskSkyBot = new THREE.Color('#f59e0b');

    const skyUniforms = {
      topColor: { value: daySkyTop.clone() },
      midColor: { value: daySkyMid.clone() },
      botColor: { value: daySkyBot.clone() },
    };
    const skyMat = track(
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: skyUniforms,
        vertexShader: `
          varying vec3 vWorldPos;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          uniform vec3 topColor;
          uniform vec3 midColor;
          uniform vec3 botColor;
          varying vec3 vWorldPos;
          void main() {
            float h = normalize(vWorldPos).y;
            vec3 col = mix(botColor, midColor, smoothstep(-0.05, 0.22, h));
            col = mix(col, topColor, smoothstep(0.22, 0.78, h));
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      }),
    );
    scene.add(new THREE.Mesh(track(new THREE.SphereGeometry(780, 28, 16)), skyMat));

    const dayFog = new THREE.Color('#ddeae7');
    const duskFog = new THREE.Color('#18233a');
    scene.fog = new THREE.FogExp2(dayFog.getHex(), 0.0022);

    const camera = new THREE.PerspectiveCamera(width < 768 ? 48 : 42, width / height, 0.4, 1150);
    camera.position.set(-14, 24, 54);

    // Lighting — Crisp Architectural Sun & Sky Fill
    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x5c7c48, 0.85);
    scene.add(hemi);

    const daySunColor = new THREE.Color('#fff5e0');
    const duskSunColor = new THREE.Color('#ffb36b');
    const sun = new THREE.DirectionalLight(daySunColor.getHex(), 1.9);
    sun.position.set(52, 54, 40);
    sun.castShadow = false;
    scene.add(sun);

    const fill = new THREE.DirectionalLight(0xcbe8ff, 0.55);
    fill.position.set(-50, 28, -40);
    scene.add(fill);

    // Lightweight Architectural Materials + Procedural Textures + Contact AO (Zero heavy PBR/shadow stalls)
    const stoneMat = track(new THREE.MeshLambertMaterial({ color: '#f6f2ea' }));
    const warmStoneMat = track(new THREE.MeshLambertMaterial({ color: '#e6dfd3' }));
    const brickTex = track(createBrickTexture('#ba4937', '#e6ddd2'));
    const plasterTex = track(createTerracottaPlasterTexture());
    const timberTex = track(createTimberSlatTexture());
    const aoTex = track(createContactAOTexture());
    const brickMat = track(new THREE.MeshLambertMaterial({ map: brickTex }));
    const slateRoofMat = track(new THREE.MeshLambertMaterial({ color: '#243247' }));
    const timberMat = track(new THREE.MeshLambertMaterial({ map: timberTex }));
    const darkSteelMat = track(new THREE.MeshLambertMaterial({ color: '#1e293b' }));
    const brushedMetalMat = track(new THREE.MeshPhongMaterial({ color: '#cbd5e1', shininess: 70 }));
    const goldMat = track(new THREE.MeshPhongMaterial({ color: '#f5c518', shininess: 85 }));
    const plazaMat = track(new THREE.MeshLambertMaterial({ color: '#e6dfd3' }));
    const roadMat = track(new THREE.MeshLambertMaterial({ color: '#38414e' }));

    // Natural Reflective Architectural Water (Calm Slate-Teal, non-neon)
    const dayWaterColor = new THREE.Color('#2c6b86');
    const duskWaterColor = new THREE.Color('#1d3861');
    const waterShaderMat = track(
      new THREE.MeshPhongMaterial({
        color: dayWaterColor.clone(),
        emissive: 0x164258,
        emissiveIntensity: 0.08,
        shininess: 95,
        specular: 0xdbeafe,
      }),
    );
    const aoMat = track(
      new THREE.MeshBasicMaterial({
        map: aoTex,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      }),
    );
    const addContactAO = (parent: THREE.Object3D, x: number, y: number, z: number, sx: number, sz: number) => {
      const m = new THREE.Mesh(track(new THREE.PlaneGeometry(sx, sz)), aoMat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, y, z);
      parent.add(m);
    };
    const greenRoofMat = track(new THREE.MeshLambertMaterial({ color: '#4d8254' }));
    const neonCyanMat = track(new THREE.MeshLambertMaterial({ color: '#78b0c9', emissive: '#3b738f', emissiveIntensity: 0.22 }));
    const beaconRedMat = track(new THREE.MeshLambertMaterial({ color: '#d9534f', emissive: '#b91c1c', emissiveIntensity: 0.6 }));
    const dayLawnColor = new THREE.Color('#6d9c66');
    const duskLawnColor = new THREE.Color('#1a3829');
    const lawnMat = track(new THREE.MeshLambertMaterial({ color: dayLawnColor.clone() }));
    const padMat = track(new THREE.MeshLambertMaterial({ color: '#5d8a57' }));

    const glassTex = track(createWindowTexture('#1e293b', '#7dd3fc', '#e0f2fe'));
    const glassMat = track(
      new THREE.MeshPhongMaterial({
        map: glassTex,
        shininess: 95,
        specular: 0xffffff,
        emissive: new THREE.Color('#0284c7'),
        emissiveIntensity: 0.14,
      }),
    );
    const tintedGlassMat = track(
      new THREE.MeshPhongMaterial({
        color: '#38bdf8',
        transparent: true,
        opacity: 0.56,
        shininess: 100,
        specular: 0xffffff,
      }),
    );

    const makeMesh = (
      parent: THREE.Object3D,
      geo: THREE.BufferGeometry,
      mat: THREE.Material,
      options?: { cast?: boolean; receive?: boolean; complexId?: string; gradeId?: string; facilityId?: string; plotId?: string },
    ) => {
      track(geo);
      const m = new THREE.Mesh(geo, mat);
      if (options?.complexId) m.userData.complexId = options.complexId;
      if (options?.gradeId) m.userData.gradeId = options.gradeId;
      if (options?.facilityId) m.userData.facilityId = options.facilityId;
      if (options?.plotId) m.userData.plotId = options.plotId;
      parent.add(m);
      return m;
    };

    // 1. VAST SCALABLE MASTER-PLANNED TERRAIN (1600 x 1600)
    const groundGeo = track(new THREE.PlaneGeometry(1600, 1600, 32, 32));
    groundGeo.rotateX(-Math.PI / 2);
    const posAttr = groundGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const z = posAttr.getZ(i);
      const dist = Math.hypot(x, z + 6);
      if (dist > 176) {
        const t = Math.min(1, (dist - 176) / 200);
        const undulation = (Math.sin(x * 0.022) * Math.cos(z * 0.02) + 1) * 7.5;
        const roadClear = Math.abs(x) < 20 && z > 20 ? 0.12 : 1;
        posAttr.setY(i, t * undulation * roadClear);
      }
    }
    groundGeo.computeVertexNormals();
    const groundMesh = new THREE.Mesh(groundGeo, lawnMat);
    scene.add(groundMesh);

    const campusPad = makeMesh(scene, new THREE.CylinderGeometry(78, 82, 0.18, 32), padMat);
    campusPad.position.set(0, 0.05, -4);

    // 2. MASTER-PLANNED VEHICULAR ROAD NETWORK WITH WIDE GREEN SETBACK FROM BUILDINGS
    // Central Gate Feeder Road + Wide 4-Sided Outer Ring Boulevards (x = -46, x = +46, z = +47, z = -57)
    makeMesh(scene, new THREE.BoxGeometry(7.6, 0.08, 130), roadMat, { cast: false }).position.set(0, 0.12, 112);
    makeMesh(scene, new THREE.BoxGeometry(340, 0.08, 6.4), roadMat, { cast: false }).position.set(0, 0.12, 47);
    makeMesh(scene, new THREE.BoxGeometry(340, 0.08, 6.2), roadMat, { cast: false }).position.set(0, 0.12, -57);
    makeMesh(scene, new THREE.BoxGeometry(6.2, 0.08, 300), roadMat, { cast: false }).position.set(-46, 0.12, -5);
    makeMesh(scene, new THREE.BoxGeometry(6.2, 0.08, 300), roadMat, { cast: false }).position.set(46, 0.12, -5);
    // Gate Entry Rotary & Landscaped Roundabout Island at South Ring Boulevard Intersection (z = 47)
    makeMesh(scene, new THREE.CylinderGeometry(7.2, 7.2, 0.1, 36), roadMat, { cast: false }).position.set(0, 0.13, 47);
    makeMesh(scene, new THREE.CylinderGeometry(3.4, 3.8, 0.4, 28), greenRoofMat).position.set(0, 0.28, 47);

    // Concrete Street Curbs along South Front Boulevard
    makeMesh(scene, new THREE.BoxGeometry(82, 0.22, 0.35), warmStoneMat, { cast: false }).position.set(0, 0.2, 43.6);
    makeMesh(scene, new THREE.BoxGeometry(36, 0.22, 0.35), warmStoneMat, { cast: false }).position.set(-25, 0.2, 50.3);
    makeMesh(scene, new THREE.BoxGeometry(36, 0.22, 0.35), warmStoneMat, { cast: false }).position.set(25, 0.2, 50.3);

    // Architectural Limestone & Dark-Steel Perimeter Safety Wall with Wide Green Setback (x = ±40, z = -52..+42)
    const perimeterWallSpecs: Array<[number, number, number, number]> = [
      // South perimeter facing Front Boulevard (leaves Main Gate [-5.8, +5.8] and East Parking Bay [10, 26] open)
      [-22.9, 42.0, 34.2, 0.48],
      [7.9, 42.0, 4.2, 0.48],
      [33.0, 42.0, 14.0, 0.48],
      // North perimeter facing North Boulevard (z = -52)
      [0, -52.0, 80.5, 0.48],
      // West perimeter facing West Boulevard (x = -40, spacious 10m+ buffer from buildings)
      [-40.0, -5.0, 0.48, 94.0],
      // East perimeter facing East Boulevard (x = +40, leaves East Sports Crosswalk [8, 16] open)
      [40.0, -22.0, 0.48, 60.0],
      [40.0, 29.0, 0.48, 26.0],
    ];
    for (const [wx, wz, ww, wd] of perimeterWallSpecs) {
      makeMesh(scene, new THREE.BoxGeometry(ww, 0.72, wd), warmStoneMat, { cast: false }).position.set(wx, 0.36, wz);
      makeMesh(scene, new THREE.BoxGeometry(ww + 0.08, 0.12, wd + 0.08), darkSteelMat, { cast: false }).position.set(wx, 0.78, wz);
    }
    // Shared scratch matrix object for instanced road markings & perimeter bollards
    const dummy = new THREE.Object3D();

    // Instanced Steel Safety Rail Posts & Illuminated Top Caps along Expanded Perimeter Wall
    const bollardGeo = track(new THREE.CylinderGeometry(0.11, 0.13, 1.08, 8));
    const bollardCapGeo = track(new THREE.CylinderGeometry(0.13, 0.13, 0.1, 8));
    const bollardInst = new THREE.InstancedMesh(bollardGeo, darkSteelMat, 110);
    const bollardCapInst = new THREE.InstancedMesh(bollardCapGeo, goldMat, 110);
    let bIdx = 0;
    const addBollard = (bx: number, bz: number) => {
      if (bIdx >= 110) return;
      dummy.position.set(bx, 0.56, bz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      bollardInst.setMatrixAt(bIdx, dummy.matrix);
      dummy.position.set(bx, 1.12, bz);
      dummy.updateMatrix();
      bollardCapInst.setMatrixAt(bIdx, dummy.matrix);
      bIdx++;
    };
    for (let x = -38; x <= -8; x += 6) addBollard(x, 42.0);
    for (let x = -38; x <= 38; x += 6.4) addBollard(x, -52.0);
    for (let z = -48; z <= 38; z += 6.2) addBollard(-40.0, z);
    for (let z = -48; z <= 4; z += 6.5) addBollard(40.0, z);
    for (let z = 18; z <= 39; z += 6.5) addBollard(40.0, z);
    bollardInst.count = bIdx;
    bollardCapInst.count = bIdx;
    scene.add(bollardInst, bollardCapInst);

    // Visitor & Parent Drop-Off Parking Plaza (Front East Bay: x = 10..26, z = 39.2)
    makeMesh(scene, new THREE.BoxGeometry(16, 0.09, 5.6), roadMat, { cast: false }).position.set(18, 0.13, 39.2);
    for (let px = 11.5; px <= 24.5; px += 2.6) {
      makeMesh(scene, new THREE.BoxGeometry(0.12, 0.02, 3.8), track(new THREE.MeshBasicMaterial({ color: '#ffffff' })), { cast: false }).position.set(px, 0.19, 39.2);
    }

    // Dashed Lane Markings + Zebra Crosswalks (Instanced)
    const dashGeo = track(new THREE.BoxGeometry(0.24, 0.02, 2.2));
    const dashMat = track(new THREE.MeshBasicMaterial({ color: '#f8fafc' }));
    const dashInst = new THREE.InstancedMesh(dashGeo, dashMat, 80);
    let dIdx = 0;
    for (let i = 0; i < 20; i++) {
      dummy.position.set(0, 0.17, 56 + i * 5.2);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      dashInst.setMatrixAt(dIdx++, dummy.matrix);
    }
    for (let i = 0; i < 32; i++) {
      dummy.position.set(-80 + i * 5.2, 0.17, 47);
      dummy.rotation.set(0, Math.PI / 2, 0);
      dummy.updateMatrix();
      dashInst.setMatrixAt(dIdx++, dummy.matrix);
    }
    for (let i = 0; i < 16; i++) {
      dummy.position.set(-3.0 + (i % 8) * 0.85, 0.17, i < 8 ? 44.2 : 49.8);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1.6, 1, 0.7);
      dummy.updateMatrix();
      dashInst.setMatrixAt(dIdx++, dummy.matrix);
    }
    dashInst.count = dIdx;
    scene.add(dashInst);

    // Electrical Utility Substation & Solar Microgrid (East Annex outside East Blvd: x = 62, z = -34)
    const utilityGroup = new THREE.Group();
    utilityGroup.position.set(62, 0, -34);
    makeMesh(utilityGroup, new THREE.BoxGeometry(9.6, 0.3, 8.2), warmStoneMat).position.y = 0.15;
    for (const tx of [-2.4, 0, 2.4]) {
      makeMesh(utilityGroup, new THREE.BoxGeometry(1.5, 1.8, 1.4), darkSteelMat).position.set(tx, 1.2, -1.6);
      makeMesh(utilityGroup, new THREE.CylinderGeometry(0.18, 0.18, 0.5, 8), brushedMetalMat).position.set(tx, 2.35, -1.6);
    }
    const solarPanelMat = track(new THREE.MeshPhongMaterial({ color: '#1e3a8a', shininess: 90 }));
    for (const sx of [-2.6, 0.4, 3.4]) {
      const bank = makeMesh(utilityGroup, new THREE.BoxGeometry(2.4, 0.1, 3.2), solarPanelMat);
      bank.rotation.x = 0.35;
      bank.position.set(sx - 0.4, 1.2, 2.0);
    }
    scene.add(utilityGroup);

    // Clean Perimeter Power Pylons along East Collector Corridor (Instanced, strictly outside East Blvd)
    const pylonPoleGeo = track(new THREE.CylinderGeometry(0.12, 0.18, 8.5, 8));
    const pylonCrossGeo = track(new THREE.BoxGeometry(2.8, 0.14, 0.14));
    const pylonPoles = new THREE.InstancedMesh(pylonPoleGeo, brushedMetalMat, 6);
    const pylonCross = new THREE.InstancedMesh(pylonCrossGeo, darkSteelMat, 6);
    for (let p = 0; p < 6; p++) {
      const pz = -36 + p * 14;
      dummy.position.set(54, 4.25, pz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      pylonPoles.setMatrixAt(p, dummy.matrix);
      dummy.position.set(54, 7.9, pz);
      dummy.updateMatrix();
      pylonCross.setMatrixAt(p, dummy.matrix);
    }
    scene.add(pylonPoles, pylonCross);

    // Continuous Unobstructed Limestone Promenade (100% open Main Gate z = 42 to North Wall z = -52) + Cross-Walkways
    makeMesh(scene, new THREE.BoxGeometry(6.4, 0.12, 92), plazaMat, { cast: false }).position.set(0, 0.16, -4);
    for (const cz of [27, 16, 4, -14, -25, -38]) {
      makeMesh(scene, new THREE.BoxGeometry(74, 0.12, 3.4), plazaMat, { cast: false }).position.set(0, 0.16, cz);
    }

    // Central Amphitheatre Quad Plaza (uninterrupted student courtyard)
    makeMesh(scene, new THREE.CylinderGeometry(7.8, 8.2, 0.22, 36), plazaMat, { cast: false }).position.set(0, 0.18, 4);
    makeMesh(scene, new THREE.CylinderGeometry(4.4, 4.4, 0.28, 32), greenRoofMat, { cast: false }).position.set(0, 0.22, 4);

    // Master-Planned Scenic Riverfront Canal well North of Campus & North Ring Blvd (z = -72)
    const riverSeg1 = makeMesh(scene, new THREE.BoxGeometry(176, 0.12, 9.5), waterShaderMat, { cast: false });
    riverSeg1.position.set(0, 0.16, -72);
    const riverBankS = makeMesh(scene, new THREE.BoxGeometry(178, 0.22, 1.1), warmStoneMat, { cast: false });
    riverBankS.position.set(0, 0.16, -66.8);

    // Tracked clickable meshes + Cutaway Roof Registry
    const clickableMeshes: THREE.Object3D[] = [];
    const roofCutawayMap = new Map<string, { roofGroup: THREE.Group; isPrivate?: boolean }>();

    // 3. GRAND ENTRANCE PORTAL & MONUMENT (Positioned cleanly on South Gate z = 42)
    const gate = new THREE.Group();
    gate.position.set(0, 0, 42);
    for (const gx of [-4.6, 4.6]) {
      const col = makeMesh(gate, new THREE.BoxGeometry(1.1, 4.0, 1.1), stoneMat, { facilityId: 'main-gate' });
      col.position.set(gx, 2.0, 0);
      clickableMeshes.push(col);
      makeMesh(gate, new THREE.BoxGeometry(1.35, 0.32, 1.35), warmStoneMat).position.set(gx, 4.1, 0);
    }
    const lintel = makeMesh(gate, new THREE.BoxGeometry(10.6, 0.9, 1.25), darkSteelMat, { facilityId: 'main-gate' });
    lintel.position.set(0, 4.25, 0);
    clickableMeshes.push(lintel);
    makeMesh(gate, new THREE.BoxGeometry(11.0, 0.16, 1.4), goldMat).position.set(0, 4.78, 0);
    const gateBannerTex = track(
      createSignTexture('EDVOURA LEARNING HUB', 'GRADES 1–12 · EXAMS & ADULT STUDY', '#0A1628', '#FFFFFF', '#F5C518'),
    );
    const gateSignFrame = makeMesh(gate, new THREE.BoxGeometry(7.3, 1.06, 0.34), goldMat, { facilityId: 'main-gate' });
    gateSignFrame.position.set(0, 4.28, 0.56);
    clickableMeshes.push(gateSignFrame);
    const gateBanner = new THREE.Mesh(
      track(new THREE.BoxGeometry(7.0, 0.88, 0.38)),
      track(new THREE.MeshBasicMaterial({ map: gateBannerTex })),
    );
    gateBanner.position.set(0, 4.28, 0.58);
    gateBanner.userData.facilityId = 'main-gate';
    gate.add(gateBanner);
    scene.add(gate);

    // Helper: add classroom interior (desks + interactive digital Google Meet smart display) for Dollhouse Cutaway
    const addClassroomInterior = (parent: THREE.Group, accentColor: string) => {
      const interior = new THREE.Group();
      const boardFrameMat = track(new THREE.MeshLambertMaterial({ color: '#0f172a' }));
      const liveScreenMat = track(
        new THREE.MeshPhongMaterial({ color: '#0284c7', emissive: '#0369a1', emissiveIntensity: 0.45, shininess: 85 }),
      );
      const deskMat = track(new THREE.MeshLambertMaterial({ color: accentColor }));
      makeMesh(interior, new THREE.BoxGeometry(3.35, 1.25, 0.1), boardFrameMat, { cast: false }).position.set(0, 1.35, -1.62);
      makeMesh(interior, new THREE.BoxGeometry(3.1, 1.02, 0.14), liveScreenMat, { cast: false }).position.set(0, 1.35, -1.59);
      for (const [dx, dz] of [
        [-1.3, 0.2],
        [0, 0.2],
        [1.3, 0.2],
        [-1.3, 1.1],
        [0, 1.1],
        [1.3, 1.1],
      ] as Array<[number, number]>) {
        makeMesh(interior, new THREE.BoxGeometry(0.85, 0.48, 0.55), timberMat, { cast: false }).position.set(dx, 0.54, dz);
        makeMesh(interior, new THREE.BoxGeometry(0.42, 0.42, 0.42), deskMat, { cast: false }).position.set(dx, 0.5, dz + 0.45);
      }
      parent.add(interior);
    };

    const addRoofPitched = (g: THREE.Group, w: number, h: number, d: number, y: number, mat: THREE.Material) => {
      const shape = new THREE.Shape();
      shape.moveTo(-w / 2, 0);
      shape.lineTo(0, h);
      shape.lineTo(w / 2, 0);
      shape.closePath();
      const extrude = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false });
      extrude.translate(0, 0, -d / 2);
      const roof = makeMesh(g, extrude, mat);
      roof.position.y = y;
      return roof;
    };

    // 4. MASTER-PLANNED ARCHITECTURAL COMPLEXES (Terracotta L-Shape 1–6, Timber U-Shape 7–9, 3-Wing Brick 10–12, Exam Prep, Staff Quarters, Adult Ed)
    const skyBlueRoofMat = track(new THREE.MeshLambertMaterial({ color: '#3b6d96' }));
    const terracottaMat = track(new THREE.MeshLambertMaterial({ map: plasterTex }));
    const brickRedMat = track(new THREE.MeshLambertMaterial({ map: brickTex }));
    const amberTimberMat = track(new THREE.MeshLambertMaterial({ map: timberTex }));
    const warmWhiteMat = track(new THREE.MeshLambertMaterial({ color: '#FBF9F5' }));
    const busBodyMat = track(new THREE.MeshPhongMaterial({ color: '#e5b324', shininess: 55 }));
    const tireMat = track(new THREE.MeshLambertMaterial({ color: '#111827' }));

    // Physical 3D Extruded Monument & Rooftop Signage Cabinet (Crown Molding + Pillars + Lightbox Faces)
    const build3DSignMonument = (
      parent: THREE.Group,
      idKey: 'complexId' | 'facilityId' | 'plotId',
      idVal: string,
      title: string,
      subtitle: string,
      accent: string,
      x: number,
      y: number,
      z: number,
      w: number,
      plaqueH: number,
      strutHeight: number,
    ) => {
      const signGroup = new THREE.Group();
      signGroup.position.set(x, y, z);

      // Dual Steel Anchor Pylons + Bolted Baseplates into roof / ground
      const strutOffset = w * 0.37;
      for (const sx of [-strutOffset, strutOffset]) {
        const strut = makeMesh(signGroup, new THREE.BoxGeometry(0.18, strutHeight, 0.22), darkSteelMat, { cast: false });
        strut.position.set(sx, -plaqueH / 2 - strutHeight * 0.42, 0);
        const plate = makeMesh(signGroup, new THREE.BoxGeometry(0.42, 0.1, 0.42), goldMat, { cast: false });
        plate.position.set(sx, -plaqueH / 2 - strutHeight * 0.82, 0);
      }

      // Deep 3D Extruded Marquee Housing + Gold Architectural Crown & Bottom Sill + Side Bevel Fins
      const frame = makeMesh(signGroup, new THREE.BoxGeometry(w + 0.28, plaqueH + 0.2, 0.42), darkSteelMat, { cast: false });
      frame.userData[idKey] = idVal;
      clickableMeshes.push(frame);

      const crown = makeMesh(signGroup, new THREE.BoxGeometry(w + 0.44, 0.14, 0.56), goldMat, { cast: false });
      crown.position.y = plaqueH / 2 + 0.14;
      const sill = makeMesh(signGroup, new THREE.BoxGeometry(w + 0.36, 0.1, 0.5), goldMat, { cast: false });
      sill.position.y = -plaqueH / 2 - 0.12;

      for (const fx of [-(w / 2 + 0.12), w / 2 + 0.12]) {
        const sideFin = makeMesh(signGroup, new THREE.BoxGeometry(0.12, plaqueH + 0.24, 0.5), goldMat, { cast: false });
        sideFin.position.x = fx;
      }

      // Overhead twin marquee spot-bars
      for (const lx of [-w * 0.24, w * 0.24]) {
        makeMesh(signGroup, new THREE.BoxGeometry(0.32, 0.06, 0.72), darkSteelMat, { cast: false }).position.set(
          lx,
          plaqueH / 2 + 0.22,
          0,
        );
      }

      const sTex = track(createSignTexture(title, subtitle, '#0A1628', '#FFFFFF', accent));
      const signMat = track(new THREE.MeshBasicMaterial({ map: sTex }));

      const frontFace = new THREE.Mesh(track(new THREE.PlaneGeometry(w, plaqueH)), signMat);
      frontFace.position.set(0, 0, 0.22);
      frontFace.userData[idKey] = idVal;
      const backFace = new THREE.Mesh(track(new THREE.PlaneGeometry(w, plaqueH)), signMat);
      backFace.position.set(0, 0, -0.22);
      backFace.rotation.y = Math.PI;
      backFace.userData[idKey] = idVal;

      signGroup.add(frontFace, backFace);
      clickableMeshes.push(frontFace, backFace);
      parent.add(signGroup);
    };

    const attachComplexSign = (
      parent: THREE.Group,
      cid: string,
      title: string,
      subtitle: string,
      accent: string,
      x: number,
      y: number,
      z: number,
      w = 5.8,
    ) => build3DSignMonument(parent, 'complexId', cid, title, subtitle, accent, x, y, z, w, 1.16, 0.78);

    const attachFacilityRooftopSign = (
      parent: THREE.Group,
      fid: string,
      title: string,
      subtitle: string,
      accent: string,
      x: number,
      y: number,
      z: number,
      w = 4.8,
    ) => build3DSignMonument(parent, 'facilityId', fid, title, subtitle, accent, x, y, z, w, 1.04, 0.72);

    // Soft Baked Contact-AO Grounding Under Main Complexes
    addContactAO(scene, 12.4, 0.17, 15, 19, 17);
    addContactAO(scene, -14, 0.17, -12, 21, 17);
    addContactAO(scene, 25, 0.17, -8, 20, 15);
    addContactAO(scene, 26.2, 0.17, 15, 15, 12);
    addContactAO(scene, 25, 0.17, -25, 15, 12);
    addContactAO(scene, -15.5, 0.17, 22.5, 14, 11);
    addContactAO(scene, -25.5, 0.17, -1, 13.5, 11.5);
    addContactAO(scene, -25.5, 0.17, 11.5, 13, 10);
    addContactAO(scene, -12.5, 0.17, -34, 14, 14);
    addContactAO(scene, 12.5, 0.17, -34, 13, 10);

    // A. ELEMENTARY SCHOOL COMPLEX (Grades 1–6) — Positioned Cleanly East of Central Promenade (12.4, 15)
    {
      const cid = 'elementary-complex';
      const el = new THREE.Group();
      el.position.set(12.4, 0, 15);
      el.scale.set(0.84, 1, 0.9);
      // Grey stone courtyard forecourt & curved drop-off plinth
      makeMesh(el, new THREE.BoxGeometry(17.6, 0.26, 15.6), plazaMat, { cast: false }).position.set(0, 0.13, 0.6);
      makeMesh(el, new THREE.BoxGeometry(8.8, 0.14, 7.6), greenRoofMat, { cast: false }).position.set(-3.4, 0.28, 3.6);
      // L-Shape North Bar (2 stories: terracotta + cream trim + uniform window ribbon)
      const elNorth = makeMesh(el, new THREE.BoxGeometry(16.0, 4.2, 5.4), terracottaMat, { complexId: cid });
      elNorth.position.set(0, 2.3, -3.4);
      clickableMeshes.push(elNorth);
      makeMesh(el, new THREE.BoxGeometry(15.0, 3.0, 5.54), glassMat, { complexId: cid }).position.set(0, 2.35, -3.4);
      makeMesh(el, new THREE.BoxGeometry(16.2, 0.26, 5.65), warmWhiteMat).position.set(0, 2.35, -3.4); // 2nd-floor cream belt course
      // L-Shape East Wing extending forward (creates crisp unmistakable L geometry)
      const elEast = makeMesh(el, new THREE.BoxGeometry(5.6, 4.2, 9.2), terracottaMat, { complexId: cid });
      elEast.position.set(5.2, 2.3, 2.8);
      clickableMeshes.push(elEast);
      makeMesh(el, new THREE.BoxGeometry(5.74, 3.0, 8.2), glassMat, { complexId: cid }).position.set(5.2, 2.35, 2.8);
      makeMesh(el, new THREE.BoxGeometry(5.85, 0.26, 9.45), warmWhiteMat).position.set(5.2, 2.35, 2.8);
      // 6 Jewel-Colored Vertical Window Mullions for Grades 1–6 (Emerald -> Topaz)
      const jewelColors = ['#15803D', '#EAB308', '#2563EB', '#E11D48', '#7E22CE', '#F59E0B'];
      jewelColors.forEach((jc, idx) => {
        const jMat = track(new THREE.MeshLambertMaterial({ color: jc }));
        makeMesh(el, new THREE.BoxGeometry(0.42, 3.8, 0.28), jMat).position.set(-6.2 + idx * 1.9, 2.3, -0.58);
      });
      // Open Architectural Framed Yellow Entrance Canopy (hollow pillars + lintel + glass double-door behind)
      makeMesh(el, new THREE.BoxGeometry(0.42, 2.8, 0.42), goldMat, { complexId: cid }).position.set(-2.6, 1.6, 0.8);
      makeMesh(el, new THREE.BoxGeometry(0.42, 2.8, 0.42), goldMat, { complexId: cid }).position.set(0.6, 1.6, 0.8);
      makeMesh(el, new THREE.BoxGeometry(3.8, 0.42, 1.9), goldMat, { complexId: cid }).position.set(-1.0, 2.95, 0.1);
      makeMesh(el, new THREE.BoxGeometry(2.6, 2.3, 0.3), tintedGlassMat, { complexId: cid }).position.set(-1.0, 1.4, -0.65);
      makeMesh(el, new THREE.BoxGeometry(4.2, 0.22, 2.2), warmStoneMat).position.set(-1.0, 0.34, 0.6);
      // Terraced Sky-Blue Roof Parapets + Clean Rooftop Stair Penthouses
      const elRoof = new THREE.Group();
      makeMesh(elRoof, new THREE.BoxGeometry(16.6, 0.34, 6.0), warmWhiteMat).position.set(0, 4.55, -3.4);
      makeMesh(elRoof, new THREE.BoxGeometry(15.8, 0.24, 5.2), skyBlueRoofMat).position.set(0, 4.78, -3.4);
      makeMesh(elRoof, new THREE.BoxGeometry(6.2, 0.34, 9.8), warmWhiteMat).position.set(5.2, 4.55, 2.8);
      makeMesh(elRoof, new THREE.BoxGeometry(5.4, 0.24, 9.0), skyBlueRoofMat).position.set(5.2, 4.78, 2.8);
      makeMesh(elRoof, new THREE.BoxGeometry(2.2, 0.9, 2.0), warmWhiteMat).position.set(5.2, 5.25, -2.8);
      makeMesh(elRoof, new THREE.BoxGeometry(1.8, 0.7, 1.6), terracottaMat).position.set(-5.2, 5.15, -3.4);
      el.add(elRoof);
      roofCutawayMap.set(cid, { roofGroup: elRoof });
      attachComplexSign(el, cid, 'ELEMENTARY SCHOOL (GRADES 1–6)', 'EMERALD TO TOPAZ PAVILIONS', '#15803D', 0, 5.95, -3.4, 6.2);
      scene.add(el);
    }

    // B. JUNIOR SECONDARY COMPLEX (Grades 7–9) — Flowing U-Shaped Green-Roofed Courtyard Wing (-14, -12)
    {
      const cid = 'junior-complex';
      const jnr = new THREE.Group();
      jnr.position.set(-14, 0, -12);
      makeMesh(jnr, new THREE.BoxGeometry(16.6, 0.28, 13.4), warmStoneMat, { cast: false }).position.set(0, 0.14, 0);
      // Main North Spine (Amber Timber + White Horizontal Cornice)
      const jSpine = makeMesh(jnr, new THREE.BoxGeometry(15.2, 4.6, 4.4), amberTimberMat, { complexId: cid });
      jSpine.position.set(0, 2.45, -3.6);
      clickableMeshes.push(jSpine);
      makeMesh(jnr, new THREE.BoxGeometry(14.0, 3.2, 4.54), glassMat, { complexId: cid }).position.set(0, 2.5, -3.6);
      makeMesh(jnr, new THREE.BoxGeometry(15.4, 0.24, 4.65), warmWhiteMat).position.set(0, 2.45, -3.6);
      // Left & Right Forward Wings forming true open U Courtyard
      for (const wx of [-5.5, 5.5]) {
        const wing = makeMesh(jnr, new THREE.BoxGeometry(4.2, 4.3, 7.6), amberTimberMat, { complexId: cid });
        wing.position.set(wx, 2.3, 1.8);
        clickableMeshes.push(wing);
        makeMesh(jnr, new THREE.BoxGeometry(3.4, 2.9, 7.74), glassMat, { complexId: cid }).position.set(wx, 2.35, 1.8);
        makeMesh(jnr, new THREE.BoxGeometry(4.4, 0.22, 7.85), warmWhiteMat).position.set(wx, 2.35, 1.8);
      }
      // Landscaped Inner Courtyard + Half-Court Sports Surface
      makeMesh(jnr, new THREE.BoxGeometry(6.2, 0.14, 6.2), greenRoofMat, { cast: false }).position.set(0, 0.34, 1.8);
      // Lush Eco-Modern Green Rooftop Parapets
      const jRoof = new THREE.Group();
      makeMesh(jRoof, new THREE.BoxGeometry(15.6, 0.28, 4.8), warmWhiteMat).position.set(0, 4.88, -3.6);
      makeMesh(jRoof, new THREE.BoxGeometry(14.6, 0.2, 3.9), greenRoofMat).position.set(0, 5.08, -3.6);
      for (const wx of [-5.5, 5.5]) {
        makeMesh(jRoof, new THREE.BoxGeometry(4.6, 0.28, 8.0), warmWhiteMat).position.set(wx, 4.58, 1.8);
        makeMesh(jRoof, new THREE.BoxGeometry(3.8, 0.2, 7.1), greenRoofMat).position.set(wx, 4.78, 1.8);
      }
      jnr.add(jRoof);
      roofCutawayMap.set(cid, { roofGroup: jRoof });
      attachComplexSign(jnr, cid, 'JUNIOR HIGH (GRADES 7–9)', 'OPAL · TURQUOISE · ONYX HALLS', '#0E7490', 0, 6.15, -3.6, 6.0);
      scene.add(jnr);
    }

    // C. SENIOR HIGH ACADEMY (Grades 10–12) — Symmetrical 3-Wing Brick & White Stone Portico Hall (25, -8)
    {
      const cid = 'senior-complex';
      const snr = new THREE.Group();
      snr.position.set(25, 0, -8);
      makeMesh(snr, new THREE.BoxGeometry(16.8, 0.32, 11.4), warmStoneMat, { cast: false }).position.set(0, 0.16, 0);
      // Left & Right Projecting Brick Wings
      for (const wx of [-5.2, 5.2]) {
        const wing = makeMesh(snr, new THREE.BoxGeometry(4.8, 5.5, 8.6), brickRedMat, { complexId: cid });
        wing.position.set(wx, 2.9, 0.2);
        clickableMeshes.push(wing);
        makeMesh(snr, new THREE.BoxGeometry(3.9, 4.1, 8.75), glassMat, { complexId: cid }).position.set(wx, 2.95, 0.2);
        makeMesh(snr, new THREE.BoxGeometry(5.05, 0.28, 8.85), warmWhiteMat).position.set(wx, 3.0, 0.2);
      }
      // Central Recessed Atrium Block + White Portico Entrance with Double-Height Glass
      const center = makeMesh(snr, new THREE.BoxGeometry(6.4, 5.5, 6.8), brickRedMat, { complexId: cid });
      center.position.set(0, 2.9, -0.6);
      clickableMeshes.push(center);
      makeMesh(snr, new THREE.BoxGeometry(5.0, 2.6, 2.4), warmWhiteMat, { complexId: cid }).position.set(0, 1.5, 3.1);
      makeMesh(snr, new THREE.BoxGeometry(3.8, 2.0, 2.55), tintedGlassMat, { complexId: cid }).position.set(0, 1.35, 3.1);
      makeMesh(snr, new THREE.BoxGeometry(3.6, 2.2, 0.4), glassMat, { complexId: cid }).position.set(0, 4.15, 2.85);
      // Crisp White Stone Roof Cornices
      const snrRoof = new THREE.Group();
      makeMesh(snrRoof, new THREE.BoxGeometry(16.0, 0.32, 9.2), warmWhiteMat).position.set(0, 5.75, 0);
      makeMesh(snrRoof, new THREE.BoxGeometry(14.8, 0.2, 8.0), slateRoofMat).position.set(0, 5.95, 0);
      snr.add(snrRoof);
      roofCutawayMap.set(cid, { roofGroup: snrRoof });
      attachComplexSign(snr, cid, 'SENIOR HIGH (GRADES 10–12)', 'HONOURS & STEM ACADEMY', '#9F1239', 0, 7.05, 0, 6.0);
      scene.add(snr);
    }

    // D. IGCSE, TOEFL & CAMBRIDGE PREP HALL (26.2, 15)
    {
      const cid = 'igcse-prep';
      const ig = new THREE.Group();
      ig.position.set(26.2, 0, 15);
      ig.scale.set(0.88, 1, 0.94);
      makeMesh(ig, new THREE.BoxGeometry(11.6, 0.32, 8.4), warmStoneMat, { cast: false }).position.y = 0.16;
      const body = makeMesh(ig, new THREE.BoxGeometry(10.4, 4.1, 6.6), warmWhiteMat, { complexId: cid });
      body.position.y = 2.25;
      clickableMeshes.push(body);
      makeMesh(ig, new THREE.BoxGeometry(9.2, 2.9, 6.75), tintedGlassMat, { complexId: cid }).position.y = 2.25;
      for (const cx of [-3.6, -1.2, 1.2, 3.6]) {
        makeMesh(ig, new THREE.CylinderGeometry(0.16, 0.16, 4.1, 10), stoneMat).position.set(cx, 2.25, 3.45);
      }
      const igRoof = new THREE.Group();
      makeMesh(igRoof, new THREE.BoxGeometry(11.2, 0.26, 7.4), skyBlueRoofMat).position.y = 4.45;
      makeMesh(igRoof, new THREE.CylinderGeometry(1.3, 1.7, 0.75, 16), tintedGlassMat).position.y = 4.95;
      ig.add(igRoof);
      roofCutawayMap.set(cid, { roofGroup: igRoof });
      attachComplexSign(ig, cid, 'IGCSE · CAMBRIDGE · TOEFL', 'INTERNATIONAL EXAMS HALL', '#1D4ED8', 0, 5.75, 2.0, 5.6);
      scene.add(ig);
    }

    // E. WAEC, NECO, GCE & JAMB PREP CENTRE (25, -25)
    {
      const cid = 'waec-prep';
      const waec = new THREE.Group();
      waec.position.set(25, 0, -25);
      makeMesh(waec, new THREE.BoxGeometry(11.4, 0.32, 8.2), warmStoneMat, { cast: false }).position.y = 0.16;
      const body = makeMesh(waec, new THREE.BoxGeometry(10.0, 3.8, 6.4), terracottaMat, { complexId: cid });
      body.position.y = 2.1;
      clickableMeshes.push(body);
      makeMesh(waec, new THREE.BoxGeometry(8.8, 2.6, 6.55), glassMat, { complexId: cid }).position.y = 2.1;
      makeMesh(waec, new THREE.BoxGeometry(0.4, 2.5, 0.4), goldMat, { complexId: cid }).position.set(-1.6, 1.45, 3.8);
      makeMesh(waec, new THREE.BoxGeometry(0.4, 2.5, 0.4), goldMat, { complexId: cid }).position.set(1.6, 1.45, 3.8);
      makeMesh(waec, new THREE.BoxGeometry(4.0, 0.35, 1.6), goldMat, { complexId: cid }).position.set(0, 2.75, 3.4);
      const wRoof = new THREE.Group();
      makeMesh(wRoof, new THREE.BoxGeometry(10.8, 0.26, 7.2), slateRoofMat).position.y = 4.15;
      addRoofPitched(wRoof, 10.8, 1.4, 7.2, 4.28, slateRoofMat);
      waec.add(wRoof);
      roofCutawayMap.set(cid, { roofGroup: wRoof });
      // Oversized Signature Golden Trophy atop WAEC / Exam Honours Hall Roof
    const trophyMat = goldMat;
    makeMesh(waec, new THREE.CylinderGeometry(0.95, 1.15, 0.45, 16), darkSteelMat).position.set(-2.6, 4.55, -0.5);
    makeMesh(waec, new THREE.CylinderGeometry(0.28, 0.42, 0.75, 12), trophyMat).position.set(-2.6, 5.1, -0.5);
    makeMesh(waec, new THREE.CylinderGeometry(0.95, 0.45, 1.15, 16), trophyMat).position.set(-2.6, 5.95, -0.5);
    for (const hSide of [-1, 1]) {
      const handle = makeMesh(waec, new THREE.TorusGeometry(0.45, 0.1, 8, 14), trophyMat);
      handle.position.set(-2.6 + hSide * 0.92, 6.0, -0.5);
    }
    attachComplexSign(waec, cid, 'WAEC · NECO · GCE · JAMB', 'NATIONAL EXAMS & CBT HALL', '#B45309', 0.8, 6.3, 0, 5.6);
      scene.add(waec);
    }

    // F. STAFF QUARTERS & FACULTY HALL (-25.5, -1 — safely clear inside West Perimeter Wall at x = -40)
    {
      const cid = 'staff-quarters';
      const stf = new THREE.Group();
      stf.position.set(-25.5, 0, -1);
      makeMesh(stf, new THREE.BoxGeometry(10.2, 0.3, 8.0), warmStoneMat, { cast: false }).position.y = 0.15;
      const body = makeMesh(stf, new THREE.BoxGeometry(9.2, 3.4, 5.8), warmWhiteMat, { complexId: cid });
      body.position.y = 1.9;
      clickableMeshes.push(body);
      makeMesh(stf, new THREE.BoxGeometry(8.0, 2.2, 5.95), glassMat, { complexId: cid }).position.y = 1.9;
      for (const tx of [-3.0, 0, 3.0]) {
        makeMesh(stf, new THREE.BoxGeometry(0.28, 3.4, 0.28), amberTimberMat).position.set(tx, 1.9, 3.02);
      }
      const sRoof = new THREE.Group();
      makeMesh(sRoof, new THREE.BoxGeometry(10.0, 0.24, 6.6), track(new THREE.MeshLambertMaterial({ color: '#7E22CE' }))).position.y = 3.72;
      addRoofPitched(sRoof, 9.8, 1.25, 6.4, 3.84, terracottaMat);
      stf.add(sRoof);
      roofCutawayMap.set(cid, { roofGroup: sRoof });
      attachComplexSign(stf, cid, 'STAFF QUARTERS & FACULTY', 'DIRECTOR OF STUDIES HALL', '#7E22CE', 0, 5.85, 0, 5.6);
      scene.add(stf);
    }

    // G. ADULT & CONTINUING EDUCATION CENTRE (-15.5, 22.5)
    {
      const cid = 'adult-education';
      const ad = new THREE.Group();
      ad.position.set(-15.5, 0, 22.5);
      makeMesh(ad, new THREE.BoxGeometry(10.8, 0.32, 7.6), warmStoneMat, { cast: false }).position.y = 0.16;
      const body = makeMesh(ad, new THREE.BoxGeometry(9.6, 3.7, 5.8), stoneMat, { complexId: cid });
      body.position.y = 2.05;
      clickableMeshes.push(body);
      makeMesh(ad, new THREE.BoxGeometry(8.6, 2.5, 5.95), tintedGlassMat, { complexId: cid }).position.y = 2.05;
      const adRoof = new THREE.Group();
      makeMesh(adRoof, new THREE.BoxGeometry(10.4, 0.26, 6.6), darkSteelMat).position.y = 4.05;
      makeMesh(adRoof, new THREE.BoxGeometry(8.2, 0.16, 4.8), greenRoofMat).position.y = 4.24;
      ad.add(adRoof);
      roofCutawayMap.set(cid, { roofGroup: adRoof });
      attachComplexSign(ad, cid, 'ADULT & LITERACY CENTRE', 'CAREER · LANGUAGES · READING', '#0F766E', 0, 5.3, 0, 5.4);
      scene.add(ad);
    }

    // H. ADMINISTRATION & CLOCK TOWER (-25.5, 11.5)
    {
      const cid = 'admin-hall';
      const admin = new THREE.Group();
      admin.position.set(-25.5, 0, 11.5);
      makeMesh(admin, new THREE.BoxGeometry(9.2, 0.36, 6.8), warmStoneMat, { cast: false }).position.y = 0.18;
      for (const sx of [-2.8, 2.8]) {
        const wing = makeMesh(admin, new THREE.BoxGeometry(2.5, 3.6, 5.0), warmWhiteMat, { complexId: cid });
        wing.position.set(sx, 2.1, 0);
        clickableMeshes.push(wing);
        makeMesh(admin, new THREE.BoxGeometry(1.9, 2.5, 5.12), glassMat, { complexId: cid }).position.set(sx, 2.1, 0);
      }
      makeMesh(admin, new THREE.BoxGeometry(4.0, 1.8, 2.8), tintedGlassMat, { complexId: cid }).position.set(0, 2.9, 0);
      const adminRoof = new THREE.Group();
      makeMesh(adminRoof, new THREE.BoxGeometry(9.4, 0.28, 5.4), darkSteelMat).position.set(0, 4.1, 0);
      makeMesh(adminRoof, new THREE.BoxGeometry(2.0, 3.0, 2.0), warmWhiteMat, { complexId: cid }).position.set(0, 5.7, -0.3);
      const adminSpire = makeMesh(adminRoof, new THREE.ConeGeometry(1.48, 1.4, 4), skyBlueRoofMat);
      adminSpire.position.set(0, 7.85, -0.3);
      adminSpire.rotation.y = Math.PI / 4;
      const clockFace = makeMesh(adminRoof, new THREE.CylinderGeometry(0.52, 0.52, 0.16, 20), goldMat);
      clockFace.rotation.x = Math.PI / 2;
      clockFace.position.set(0, 6.1, 0.72);
      admin.add(adminRoof);
      roofCutawayMap.set(cid, { roofGroup: adminRoof });
      attachComplexSign(admin, cid, 'ADMINISTRATION TOWER', 'ADMISSIONS & STUDENT SERVICES', '#F5C518', 0, 5.15, 2.1, 5.2);
      scene.add(admin);
    }

    // I. GRAND CANTILEVERED ROTUNDA LIBRARY (-12.5, -34)
    {
      const cid = 'library-centre';
      const lib = new THREE.Group();
      lib.position.set(-12.5, 0, -34);
      makeMesh(lib, new THREE.CylinderGeometry(5.2, 5.4, 0.36, 28), warmStoneMat).position.y = 0.18;
      const libDrum = makeMesh(lib, new THREE.CylinderGeometry(4.4, 4.4, 3.8, 28), brickMat, { complexId: cid });
      libDrum.position.y = 2.25;
      clickableMeshes.push(libDrum);
      makeMesh(lib, new THREE.CylinderGeometry(4.5, 4.5, 1.7, 28), glassMat, { complexId: cid }).position.y = 2.4;
      const libRoof = new THREE.Group();
      makeMesh(libRoof, new THREE.CylinderGeometry(5.2, 5.2, 0.34, 28), warmWhiteMat).position.y = 4.3;
      makeMesh(libRoof, new THREE.CylinderGeometry(2.4, 2.8, 0.95, 24), tintedGlassMat).position.y = 4.9;
      lib.add(libRoof);
      roofCutawayMap.set(cid, { roofGroup: libRoof });
      // Giant Open Book Landmark atop Grand Rotunda Library Roof
    const bookBase = new THREE.Group();
    bookBase.position.set(-1.8, 5.55, -1.6);
    const leftPage = makeMesh(bookBase, new THREE.BoxGeometry(1.5, 0.16, 1.8), stoneMat);
    leftPage.position.set(-0.72, 0.25, 0);
    leftPage.rotation.z = 0.28;
    const rightPage = makeMesh(bookBase, new THREE.BoxGeometry(1.5, 0.16, 1.8), stoneMat);
    rightPage.position.set(0.72, 0.25, 0);
    rightPage.rotation.z = -0.28;
    makeMesh(bookBase, new THREE.BoxGeometry(0.32, 0.22, 1.9), track(new THREE.MeshLambertMaterial({ color: '#4F46E5' }))).position.set(0, 0.08, 0);
    lib.add(bookBase);
    attachComplexSign(lib, cid, 'GRAND ROTUNDA LIBRARY', 'BOOKS · AUDIO · CURRICULUM', '#4F46E5', 0.6, 5.55, 3.1, 5.4);
      scene.add(lib);
    }

    // J. SCIENCE & 3D STEM OBSERVATORY LAB (12.5, -34)
    let sciAtomGroup: THREE.Group | null = null;
    {
      const cid = 'science-lab';
      const sci = new THREE.Group();
      sci.position.set(12.5, 0, -34);
      makeMesh(sci, new THREE.BoxGeometry(8.8, 0.36, 6.6), warmStoneMat).position.y = 0.18;
      const sciBody = makeMesh(sci, new THREE.BoxGeometry(7.8, 3.4, 5.4), warmWhiteMat, { complexId: cid });
      sciBody.position.y = 2.0;
      clickableMeshes.push(sciBody);
      makeMesh(sci, new THREE.BoxGeometry(6.8, 2.1, 5.55), glassMat, { complexId: cid }).position.y = 2.0;
      const sciRoof = new THREE.Group();
      makeMesh(sciRoof, new THREE.SphereGeometry(2.3, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), tintedGlassMat).position.y = 3.7;
      sci.add(sciRoof);
      roofCutawayMap.set(cid, { roofGroup: sciRoof });
      // Orbiting Atom Crown atop Science & 3D STEM Observatory Roof
      const atomCrown = new THREE.Group();
      atomCrown.position.set(-1.6, 5.9, -1.4);
      makeMesh(atomCrown, new THREE.SphereGeometry(0.45, 14, 14), goldMat);
      for (let r = 0; r < 3; r++) {
        const ring = makeMesh(atomCrown, new THREE.TorusGeometry(1.15, 0.06, 8, 24), neonCyanMat, { cast: false });
        ring.rotation.x = Math.PI / 3 + r * 0.45;
        ring.rotation.y = r * (Math.PI / 3);
      }
      sci.add(atomCrown);
      sciAtomGroup = atomCrown;
      attachComplexSign(sci, cid, 'SCIENCE & 3D STEM LAB', 'ANATOMY · MATH · PHYSICS', '#0284C7', 0.7, 4.95, 2.1, 5.4);
      scene.add(sci);
    }

    // K. YELLOW SCHOOL SHUTTLES & CAMPUS VEHICLES (Drop-Off Plaza + Active Roadway)
    const headlightMat = track(new THREE.MeshBasicMaterial({ color: '#FEF08A' }));
    const rimMat = track(new THREE.MeshPhongMaterial({ color: '#E2E8F0', shininess: 90 }));
    const buildSchoolBus = (colorMat: THREE.Material) => {
      const bus = new THREE.Group();
      makeMesh(bus, new THREE.BoxGeometry(3.8, 1.32, 1.65), colorMat).position.y = 0.94;
      makeMesh(bus, new THREE.BoxGeometry(3.5, 0.14, 1.48), warmWhiteMat).position.y = 1.64;
      makeMesh(bus, new THREE.BoxGeometry(3.3, 0.54, 1.68), darkSteelMat).position.y = 1.14;
      makeMesh(bus, new THREE.BoxGeometry(0.95, 0.88, 1.55), colorMat).position.set(1.9, 0.72, 0);
      makeMesh(bus, new THREE.BoxGeometry(0.1, 0.42, 1.32), tintedGlassMat).position.set(1.94, 1.3, 0);
      makeMesh(bus, new THREE.BoxGeometry(0.14, 0.16, 1.68), darkSteelMat).position.set(2.38, 0.42, 0);
      for (const lz of [-0.52, 0.52]) {
        makeMesh(bus, new THREE.SphereGeometry(0.11, 8, 8), headlightMat, { cast: false }).position.set(2.38, 0.66, lz);
      }
      for (const [wx, wz] of [[-1.1, 0.82], [-1.1, -0.82], [1.25, 0.82], [1.25, -0.82]]) {
        const w = makeMesh(bus, new THREE.CylinderGeometry(0.32, 0.32, 0.24, 12), tireMat);
        w.rotation.x = Math.PI / 2;
        w.position.set(wx, 0.32, wz);
        const rim = makeMesh(bus, new THREE.CylinderGeometry(0.16, 0.16, 0.26, 8), rimMat, { cast: false });
        rim.rotation.x = Math.PI / 2;
        rim.position.set(wx, 0.32, wz);
      }
      return bus;
    };

    // Parked yellow school buses cleanly angled outside Elementary Forecourt & Visitor Parking with Contact AO
    for (const [bx, bz, ry] of [[6.8, 31.8, 0.2], [11.8, 32.4, -0.15], [16.5, 39.2, 0], [21.8, 39.2, 0]] as Array<[number, number, number]>) {
      const b = buildSchoolBus(busBodyMat);
      b.position.set(bx, 0.16, bz);
      b.rotation.y = ry;
      scene.add(b);
      addContactAO(scene, bx, 0.17, bz, 4.6, 2.8);
    }

    // Moving Shuttle Vehicles cruising South Front Boulevard & 4-Sided Outer Campus Ring Road
    const movingShuttle1 = buildSchoolBus(busBodyMat);
    movingShuttle1.position.set(-40, 0.16, 47);
    scene.add(movingShuttle1);
    const movingCarMat = track(new THREE.MeshPhongMaterial({ color: '#E2E8F0', shininess: 75 }));
    const movingCar = buildSchoolBus(movingCarMat);
    movingCar.scale.set(0.75, 0.72, 0.82);
    movingCar.position.set(46, 0.16, 12);
    movingCar.rotation.y = Math.PI / 2;
    scene.add(movingCar);

    // D. TELECOM & INTERNET TOWER ON EAST UTILITY RIDGE (60, 0, -16 — safely outside East Ring Boulevard)
    const towerGroup = new THREE.Group();
    towerGroup.position.set(60, 0, -16);
    // Elevated earthen ridge pad
    makeMesh(towerGroup, new THREE.CylinderGeometry(6.5, 9.2, 2.2, 24), padMat).position.y = 1.1;
    // Equipment shelter
    const shelter = makeMesh(towerGroup, new THREE.BoxGeometry(3.2, 1.8, 2.4), stoneMat);
    shelter.position.set(-2.2, 3.1, 1.8);
    // 4-leg lattice tower structure
    const towerBaseY = 2.2;
    const towerH = 22.0;
    const legs: Array<[number, number, number, number]> = [
      [-1.3, -1.3, -0.35, -0.35],
      [1.3, -1.3, 0.35, -0.35],
      [1.3, 1.3, 0.35, 0.35],
      [-1.3, 1.3, -0.35, 0.35],
    ];
    for (const [bx, bz, tx, tz] of legs) {
      const legMesh = makeMesh(towerGroup, new THREE.CylinderGeometry(0.08, 0.14, towerH, 6), brushedMetalMat);
      legMesh.position.set((bx + tx) / 2, towerBaseY + towerH / 2, (bz + tz) / 2);
      legMesh.rotation.z = Math.atan2(bx - tx, towerH);
      legMesh.rotation.x = -Math.atan2(bz - tz, towerH);
    }
    for (let tier = 0; tier < 5; tier++) {
      const tFrac = tier / 5;
      const y = towerBaseY + 3.2 + tier * 3.8;
      const span = 2.6 * (1 - tFrac * 0.65);
      makeMesh(towerGroup, new THREE.BoxGeometry(span, 0.1, span), darkSteelMat, { cast: false }).position.y = y;
    }
    // Microwave dishes
    for (const [dy, ry] of [
      [15.5, 0.4],
      [18.2, -1.1],
      [18.2, 2.2],
    ] as Array<[number, number]>) {
      const dish = makeMesh(towerGroup, new THREE.CylinderGeometry(0.75, 0.18, 0.4, 14), stoneMat);
      dish.rotation.z = Math.PI / 2;
      dish.rotation.y = ry;
      dish.position.set(Math.cos(ry) * 0.9, dy, Math.sin(ry) * 0.9);
    }
    // Top Spire & Pulsing Aviation Beacon
    makeMesh(towerGroup, new THREE.CylinderGeometry(0.05, 0.1, 3.6, 6), brushedMetalMat).position.y = towerBaseY + towerH + 1.8;
    const beaconMesh = makeMesh(towerGroup, new THREE.SphereGeometry(0.32, 12, 12), beaconRedMat, { cast: false });
    beaconMesh.position.y = towerBaseY + towerH + 3.65;
    scene.add(towerGroup);

    // E. STUDENT GAMING & ESPORTS ARENA (-27.5, 0, -24.5 — cleanly inside West Perimeter Wall, clear of West Blvd)
    const gaming = new THREE.Group();
    gaming.position.set(-27.5, 0, -24.5);
    makeMesh(gaming, new THREE.BoxGeometry(9.4, 0.36, 7.4), darkSteelMat).position.y = 0.18;
    const gamingShell = makeMesh(gaming, new THREE.BoxGeometry(8.4, 3.1, 6.2), darkSteelMat, { facilityId: 'gaming-arena' });
    gamingShell.position.y = 1.9;
    clickableMeshes.push(gamingShell);
    makeMesh(gaming, new THREE.BoxGeometry(7.2, 2.2, 6.32), tintedGlassMat, { facilityId: 'gaming-arena' }).position.y = 1.9;
    // Neon Cyan Accent Strips
    makeMesh(gaming, new THREE.BoxGeometry(8.8, 0.14, 6.6), neonCyanMat, { cast: false }).position.y = 3.52;
    // Interior Gaming Rigs & Glowing Monitors (Visible in Cutaway & through Glass!)
    for (let row = -1; row <= 1; row += 2) {
      for (let col = -2; col <= 2; col += 2) {
        makeMesh(gaming, new THREE.BoxGeometry(1.1, 0.55, 0.7), timberMat, { cast: false }).position.set(col, 0.65, row * 1.4);
        makeMesh(gaming, new THREE.BoxGeometry(0.95, 0.52, 0.08), neonCyanMat, { cast: false }).position.set(col, 1.2, row * 1.4);
      }
    }
    const gamingRoof = new THREE.Group();
    makeMesh(gamingRoof, new THREE.BoxGeometry(9.0, 0.32, 6.8), slateRoofMat).position.y = 3.72;
    makeMesh(gamingRoof, new THREE.BoxGeometry(4.2, 0.2, 2.8), tintedGlassMat).position.y = 3.96;
    gaming.add(gamingRoof);
    roofCutawayMap.set('gaming-arena', { roofGroup: gamingRoof });
    attachFacilityRooftopSign(gaming, 'gaming-arena', 'LOGIC & QUIZ ARENA', 'LEARNING GAMES & COMPETITIONS', '#06B6D4', 0, 4.9, 0, 5.0);
    scene.add(gaming);

    // F. VR & IMMERSIVE INNOVATION LAB (27, 0, -40.5 — cleanly inside NE Campus Lawn, clear of East Blvd)
    const vrLab = new THREE.Group();
    vrLab.position.set(27, 0, -40.5);
    makeMesh(vrLab, new THREE.CylinderGeometry(5.2, 5.5, 0.36, 32), warmStoneMat).position.y = 0.18;
    const vrGlass = makeMesh(vrLab, new THREE.CylinderGeometry(4.4, 4.4, 3.1, 32), tintedGlassMat, { facilityId: 'vr-lab' });
    vrGlass.position.y = 1.9;
    clickableMeshes.push(vrGlass);
    // Interior Holographic Core + VR Pods
    const vrCore = makeMesh(vrLab, new THREE.CylinderGeometry(0.65, 0.65, 2.3, 16), neonCyanMat, { cast: false });
    vrCore.position.y = 1.5;
    for (let p = 0; p < 5; p++) {
      const ang = (p / 5) * Math.PI * 2;
      makeMesh(vrLab, new THREE.CylinderGeometry(0.55, 0.65, 0.6, 12), darkSteelMat, { cast: false }).position.set(
        Math.cos(ang) * 2.5,
        0.65,
        Math.sin(ang) * 2.5,
      );
    }
    const vrRoof = new THREE.Group();
    makeMesh(vrRoof, new THREE.CylinderGeometry(4.9, 4.9, 0.28, 32), brushedMetalMat).position.y = 3.55;
    makeMesh(vrRoof, new THREE.TorusGeometry(3.1, 0.14, 8, 32), neonCyanMat, { cast: false }).position.y = 3.74;
    vrRoof.children[1].rotation.x = Math.PI / 2;
    vrLab.add(vrRoof);
    roofCutawayMap.set('vr-lab', { roofGroup: vrRoof });
    attachFacilityRooftopSign(vrLab, 'vr-lab', 'VIRTUAL REALITY & AI LAB', 'IMMERSIVE 3D LEARNING STUDIO', '#6366F1', 0, 4.7, 2.4, 5.0);
    scene.add(vrLab);

    // G. REMAINING CAMPUS FACILITIES (Skip complexes already built as landmarks above)
    CAMPUS_FACILITIES.forEach((fac) => {
      if (
        [
          'main-gate',
          'admin-hall',
          'library-centre',
          'science-lab',
          'sports-pitch',
          'basketball-court',
          'telecom-tower',
          'gaming-arena',
          'vr-lab',
          'adult-education',
          'staff-lounge',
          'exam-centre',
          'tutoring-hub',
          'student-plots',
        ].includes(fac.id)
      ) {
        return;
      }
      const fg = new THREE.Group();
      fg.position.set(fac.position.x, 0, fac.position.z);
      makeMesh(fg, new THREE.BoxGeometry(6.2, 0.3, 4.8), warmStoneMat).position.y = 0.15;
      const body = makeMesh(fg, new THREE.BoxGeometry(5.4, 2.9, 4.0), stoneMat, { facilityId: fac.id });
      body.position.y = 1.75;
      clickableMeshes.push(body);
      makeMesh(fg, new THREE.BoxGeometry(4.6, 1.8, 4.12), glassMat).position.y = 1.75;
      addClassroomInterior(fg, fac.accentColor);
      const roofGroup = new THREE.Group();
      makeMesh(roofGroup, new THREE.BoxGeometry(5.8, 0.25, 4.4), slateRoofMat).position.y = 3.32;
      fg.add(roofGroup);
      roofCutawayMap.set(fac.id, { roofGroup });
      attachFacilityRooftopSign(
        fg,
        fac.id,
        fac.name.toUpperCase(),
        fac.status === 'planned' ? 'COMING SOON' : fac.category.toUpperCase(),
        fac.accentColor,
        0,
        4.35,
        0,
        4.8,
      );
      scene.add(fg);
    });

    // H. STUDENT PROGRESSION LAND PLOTS DISTRICT (West Cul-de-Sac: Stage 0–3)
    const stakeMatrices: THREE.Matrix4[] = [];
    STUDENT_LAND_PLOTS.forEach((plot) => {
      const pg = new THREE.Group();
      pg.position.set(plot.position.x, 0, plot.position.z);
      // Cleared manicured parcel base (compact 5.8x5.2 lot in South-West Innovation Village)
      const parcel = makeMesh(
        pg,
        new THREE.BoxGeometry(5.8, 0.14, 5.2),
        track(new THREE.MeshLambertMaterial({ color: plot.stage === 0 ? '#7ec86c' : '#94d182' })),
        { cast: false, plotId: plot.id },
      );
      parcel.position.y = 0.12;
      clickableMeshes.push(parcel);

      // 4 corner stakes recorded for InstancedMesh
      for (const [sx, sz] of [[-2.6, -2.3], [2.6, -2.3], [-2.6, 2.3], [2.6, 2.3]]) {
        const m = new THREE.Matrix4().makeTranslation(plot.position.x + sx, 0.45, plot.position.z + sz);
        stakeMatrices.push(m);
      }

      if (plot.stage >= 1) {
        // Poured concrete slab foundation
        const pad = makeMesh(pg, new THREE.BoxGeometry(4.8, 0.24, 4.2), warmStoneMat, { plotId: plot.id });
        pad.position.y = 0.24;
        clickableMeshes.push(pad);
      }
      if (plot.stage === 1) {
        // Timber framing beams
        for (const [fx, fz] of [[-2.0, -1.7], [2.0, -1.7], [-2.0, 1.7], [2.0, 1.7]]) {
          makeMesh(pg, new THREE.BoxGeometry(0.16, 2.1, 0.16), timberMat, { plotId: plot.id }).position.set(fx, 1.35, fz);
        }
        makeMesh(pg, new THREE.BoxGeometry(4.3, 0.16, 3.6), timberMat).position.y = 2.4;
      }
      if (plot.stage >= 2) {
        // Modern student studio cabin
        const cabin = makeMesh(pg, new THREE.BoxGeometry(4.6, 2.3, 3.9), stoneMat, { plotId: plot.id });
        cabin.position.y = 1.45;
        clickableMeshes.push(cabin);
        makeMesh(pg, new THREE.BoxGeometry(3.6, 1.5, 4.02), glassMat, { plotId: plot.id }).position.y = 1.45;
        const pRoof = new THREE.Group();
        if (plot.stage === 3) {
          // Multi-level upper residence + balcony + solar
          const level2 = makeMesh(pRoof, new THREE.BoxGeometry(4.2, 1.9, 3.6), timberMat, { plotId: plot.id });
          level2.position.set(0.2, 3.45, 0);
          clickableMeshes.push(level2);
          makeMesh(pRoof, new THREE.BoxGeometry(3.4, 1.2, 3.72), glassMat).position.set(0.2, 3.45, 0);
          makeMesh(pRoof, new THREE.BoxGeometry(4.6, 0.22, 4.0), slateRoofMat).position.set(0.2, 4.5, 0);
          makeMesh(pRoof, new THREE.BoxGeometry(5.0, 0.18, 1.2), warmStoneMat).position.set(0, 2.55, 2.0);
        } else {
          makeMesh(pRoof, new THREE.BoxGeometry(5.0, 0.24, 4.3), slateRoofMat).position.y = 2.7;
        }
        pg.add(pRoof);
        roofCutawayMap.set(plot.id, { roofGroup: pRoof, isPrivate: plot.isPrivate });
      }

      build3DSignMonument(
        pg,
        'plotId',
        plot.id,
        plot.label.toUpperCase(),
        `STAGE ${plot.stage} · ${plot.isPrivate ? 'PRIVATE' : 'PUBLIC'}`,
        plot.isPrivate ? '#F59E0B' : '#22C55E',
        0,
        1.15,
        3.15,
        3.1,
        0.74,
        0.52,
      );
      scene.add(pg);
    });

    // Instanced Plot Corner Stakes
    if (stakeMatrices.length > 0) {
      const stakeGeo = track(new THREE.CylinderGeometry(0.06, 0.06, 0.65, 6));
      const stakeInst = new THREE.InstancedMesh(stakeGeo, goldMat, stakeMatrices.length);
      stakeMatrices.forEach((mat, i) => stakeInst.setMatrixAt(i, mat));
      scene.add(stakeInst);
    }

    // I. ATHLETICS TRACK, FOOTBALL PITCH, BASKETBALL COURT & AQUATIC DECK (East Campus Sports Complex: 64, 0, 12 — keeps Central Walkway 100% open!)
    const sports = new THREE.Group();
    sports.position.set(64, 0, 12);
    makeMesh(scene, new THREE.BoxGeometry(24.0, 0.14, 23.0), padMat, { cast: false }).position.set(64, 0.08, 13.5);
    // Zebra crosswalk connecting East Gate across East Ring Blvd (x = 46) to Sports Complex
    for (let zx = 0; zx < 5; zx++) {
      makeMesh(scene, new THREE.BoxGeometry(4.4, 0.03, 0.55), track(new THREE.MeshBasicMaterial({ color: '#ffffff' })), { cast: false }).position.set(46, 0.18, 10.2 + zx * 1.15);
    }
    const trackSurface = makeMesh(
      sports,
      new THREE.CylinderGeometry(8.6, 8.6, 0.12, 32),
      track(new THREE.MeshLambertMaterial({ color: '#c84b31' })),
      { cast: false, facilityId: 'sports-pitch' },
    );
    trackSurface.scale.set(1.24, 1, 0.74);
    trackSurface.position.y = 0.14;
    clickableMeshes.push(trackSurface);
    const pitchTex = track(createPitchTexture());
    const pitch = makeMesh(
      sports,
      new THREE.BoxGeometry(9.4, 0.14, 5.2),
      track(new THREE.MeshLambertMaterial({ map: pitchTex })),
      { cast: false, facilityId: 'sports-pitch' },
    );
    pitch.position.y = 0.17;
    clickableMeshes.push(pitch);
    // White Football Goalposts on East & West Pitch Ends
    const goalPostMat = track(new THREE.MeshLambertMaterial({ color: '#ffffff' }));
    for (const gx of [-4.55, 4.55]) {
      makeMesh(sports, new THREE.BoxGeometry(0.1, 0.85, 0.1), goalPostMat).position.set(gx, 0.65, -0.85);
      makeMesh(sports, new THREE.BoxGeometry(0.1, 0.85, 0.1), goalPostMat).position.set(gx, 0.65, 0.85);
      makeMesh(sports, new THREE.BoxGeometry(0.1, 0.1, 1.8), goalPostMat).position.set(gx, 1.05, 0);
    }
    const soccerBall = makeMesh(
      sports,
      new THREE.SphereGeometry(0.18, 12, 12),
      track(new THREE.MeshLambertMaterial({ color: '#f8fafc' })),
    );
    soccerBall.position.set(0, 0.42, 0);
    attachFacilityRooftopSign(sports, 'sports-pitch', 'FOOTBALL PITCH & TRACK', 'ATHLETICS & TEAM SPORTS', '#15803D', 0, 2.3, -5.8, 5.2);
    scene.add(sports);

    // East Sports Complex Swimming Pool (64, 0, 22.5)
    makeMesh(scene, new THREE.BoxGeometry(5.8, 0.18, 3.6), warmStoneMat, { cast: false, facilityId: 'sports-pitch' }).position.set(64, 0.16, 22.5);
    makeMesh(scene, new THREE.BoxGeometry(4.8, 0.2, 2.7), waterShaderMat, { cast: false, facilityId: 'sports-pitch' }).position.set(64, 0.18, 22.5);

    // Campus Basketball Court (Central Quadrangle: 10.8, 0, -4.5 — safely clear of Senior High walls and promenade)
    const courtGroup = new THREE.Group();
    courtGroup.position.set(10.8, 0, -4.5);
    const courtPad = makeMesh(
      courtGroup,
      new THREE.BoxGeometry(8.6, 0.24, 5.2),
      track(new THREE.MeshLambertMaterial({ color: '#1e3a8a' })),
      { cast: false, facilityId: 'basketball-court' },
    );
    courtPad.position.y = 0.16;
    clickableMeshes.push(courtPad);
    const courtTex = track(createBasketballCourtTexture());
    const courtSurface = makeMesh(
      courtGroup,
      new THREE.BoxGeometry(7.8, 0.24, 4.4),
      track(new THREE.MeshLambertMaterial({ map: courtTex })),
      { cast: false, facilityId: 'basketball-court' },
    );
    courtSurface.position.y = 0.20;
    clickableMeshes.push(courtSurface);
    // Basketball Hoops, Backboards, Rims & Nets
    const rimOrangeMat = track(new THREE.MeshLambertMaterial({ color: '#f97316' }));
    const boardGlassMat = track(new THREE.MeshPhongMaterial({ color: '#e2e8f0', emissive: '#1e293b', emissiveIntensity: 0.12, shininess: 80 }));
    const netMat = track(new THREE.MeshBasicMaterial({ color: '#f8fafc', wireframe: true }));
    for (const bx of [-3.55, 3.55]) {
      const dir = bx < 0 ? 1 : -1;
      makeMesh(courtGroup, new THREE.BoxGeometry(0.16, 2.05, 0.16), darkSteelMat).position.set(bx - dir * 0.28, 1.15, 0);
      makeMesh(courtGroup, new THREE.BoxGeometry(0.32, 0.12, 0.12), darkSteelMat).position.set(bx - dir * 0.12, 1.92, 0);
      makeMesh(courtGroup, new THREE.BoxGeometry(0.1, 0.9, 1.35), boardGlassMat, { facilityId: 'basketball-court' }).position.set(bx, 1.98, 0);
      makeMesh(courtGroup, new THREE.BoxGeometry(0.12, 0.36, 0.56), rimOrangeMat).position.set(bx + dir * 0.02, 1.88, 0);
      const rim = makeMesh(courtGroup, new THREE.TorusGeometry(0.22, 0.045, 8, 16), rimOrangeMat);
      rim.position.set(bx + dir * 0.26, 1.72, 0);
      rim.rotation.x = Math.PI / 2;
      const net = makeMesh(courtGroup, new THREE.CylinderGeometry(0.2, 0.12, 0.3, 10, 1, true), netMat, { cast: false });
      net.position.set(bx + dir * 0.26, 1.56, 0);
    }
    const basketballMesh = makeMesh(
      courtGroup,
      new THREE.SphereGeometry(0.18, 12, 12),
      rimOrangeMat,
    );
    basketballMesh.position.set(0, 0.5, 0);
    attachFacilityRooftopSign(courtGroup, 'basketball-court', 'CAMPUS BASKETBALL COURT', 'PHYSICAL EDUCATION & GAMES', '#EA580C', 0, 2.85, -3.1, 5.0);
    scene.add(courtGroup);

    // 5B. SURROUNDING COMMUNITY HOUSES, OUTER AVENUES, CITY SKYLINE & FUTURE EXPANSION PLOT
    // Outer Avenue Grid beyond the campus compound & 4-sided perimeter ring roads
    const outerRoadsE_W: Array<[number, number, number]> = [
      [0, 82, 340],
      [0, 126, 350],
      [0, -94, 340],
      [0, -138, 350],
    ];
    for (const [rx, rz, rw] of outerRoadsE_W) {
      makeMesh(scene, new THREE.BoxGeometry(rw, 0.08, 5.6), roadMat, { cast: false }).position.set(rx, 0.11, rz);
    }
    const outerRoadsN_S: Array<[number, number, number]> = [
      [-86, 0, 320],
      [86, 0, 320],
      [-132, 0, 320],
      [132, 0, 320],
    ];
    for (const [rx, rz, rd] of outerRoadsN_S) {
      makeMesh(scene, new THREE.BoxGeometry(5.6, 0.08, rd), roadMat, { cast: false }).position.set(rx, 0.11, rz);
    }
    // Stone Road Bridges spanning North Riverfront Canal (z = -72)
    for (const brX of [-86, -46, 46, 86]) {
      makeMesh(scene, new THREE.BoxGeometry(7.2, 0.28, 12.5), warmStoneMat, { cast: false }).position.set(brX, 0.25, -72);
    }

    // Future STEM Wing Expansion Plot with Animated Yellow Tower Crane (-62, -18 — strictly outside West Ring Blvd)
    const craneGroup = new THREE.Group();
    craneGroup.position.set(-62, 0, -18);
    makeMesh(craneGroup, new THREE.BoxGeometry(11.2, 0.3, 9.0), warmStoneMat, { cast: false }).position.y = 0.15;
    makeMesh(craneGroup, new THREE.BoxGeometry(8.4, 2.2, 6.2), track(new THREE.MeshLambertMaterial({ color: '#e2d7c5' }))).position.set(0.6, 1.35, 0.4);
    for (const sx of [-3.4, 0.6, 4.6]) {
      makeMesh(craneGroup, new THREE.BoxGeometry(0.24, 3.8, 0.24), darkSteelMat).position.set(sx, 2.0, -2.5);
    }
    const craneYellowMat = track(new THREE.MeshLambertMaterial({ color: '#f59e0b' }));
    makeMesh(craneGroup, new THREE.BoxGeometry(0.95, 16.5, 0.95), craneYellowMat).position.set(-3.2, 8.25, 2.6);
    const craneJibGroup = new THREE.Group();
    craneJibGroup.position.set(-3.2, 16.2, 2.6);
    makeMesh(craneJibGroup, new THREE.BoxGeometry(13.5, 0.72, 0.72), craneYellowMat).position.set(4.2, 0, 0);
    makeMesh(craneJibGroup, new THREE.BoxGeometry(1.8, 1.1, 1.1), darkSteelMat).position.set(-2.2, 0.1, 0);
    makeMesh(craneJibGroup, new THREE.CylinderGeometry(0.05, 0.05, 5.8, 6), darkSteelMat).position.set(8.6, -2.9, 0);
    makeMesh(craneJibGroup, new THREE.BoxGeometry(1.1, 0.5, 1.1), goldMat).position.set(8.6, -5.8, 0);
    craneGroup.add(craneJibGroup);
    scene.add(craneGroup);

    // Central Courtyard Edvoura Milestone Totem (4.6, 4.2 — clear of central walkways)
    const totemGroup = new THREE.Group();
    totemGroup.position.set(4.6, 0, 4.2);
    makeMesh(totemGroup, new THREE.CylinderGeometry(1.3, 1.55, 0.4, 16), warmStoneMat).position.y = 0.2;
    makeMesh(totemGroup, new THREE.BoxGeometry(1.15, 5.2, 0.85), track(new THREE.MeshLambertMaterial({ color: '#0A1628' }))).position.y = 2.95;
    makeMesh(totemGroup, new THREE.BoxGeometry(1.32, 0.34, 1.02), goldMat).position.y = 5.65;
    const totemFaceMat = track(
      new THREE.MeshBasicMaterial({
        map: track(createSignTexture('EDVOURA CAMPUS', 'GRADES 1–12 · EXCELLENCE', '#0A1628', '#FFFFFF', '#F5C518')),
      }),
    );
    const totemFront = new THREE.Mesh(track(new THREE.PlaneGeometry(1.0, 2.8)), totemFaceMat);
    totemFront.position.set(0, 3.2, 0.44);
    const totemBack = new THREE.Mesh(track(new THREE.PlaneGeometry(1.0, 2.8)), totemFaceMat);
    totemBack.position.set(0, 3.2, -0.44);
    totemBack.rotation.y = Math.PI;
    totemGroup.add(totemFront, totemBack);
    scene.add(totemGroup);

    // Pronounced Webbo3-Style Tutor Edina Outdoor Billboards at Main Gate Plaza (-7.4, 36.5) + Quad Center (-5.5, 2.0)
    const buildEdinaBillboard = (bx: number, bz: number, ry: number, scaleScalar: number, headlineTop: string, headlineGold: string, subLine: string, pillText: string) => {
      const grp = new THREE.Group();
      grp.position.set(bx, 0, bz);
      grp.rotation.y = ry;
      grp.scale.setScalar(scaleScalar);
      // Architectural plinth & twin heavy steel support columns
      makeMesh(grp, new THREE.BoxGeometry(5.6, 0.32, 1.15), warmStoneMat).position.set(0, 0.16, 0);
      makeMesh(grp, new THREE.BoxGeometry(5.3, 0.16, 0.92), goldMat).position.set(0, 0.36, 0);
      makeMesh(grp, new THREE.CylinderGeometry(0.18, 0.24, 2.5, 10), darkSteelMat).position.set(-1.95, 1.55, 0);
      makeMesh(grp, new THREE.CylinderGeometry(0.18, 0.24, 2.5, 10), darkSteelMat).position.set(1.95, 1.55, 0);
      // Gold-trimmed illuminated cabinet & housing
      makeMesh(grp, new THREE.BoxGeometry(5.5, 3.25, 0.34), goldMat).position.set(0, 3.75, 0);
      makeMesh(grp, new THREE.BoxGeometry(5.22, 2.98, 0.38), darkSteelMat).position.set(0, 3.75, 0);
      makeMesh(grp, new THREE.BoxGeometry(5.5, 0.22, 0.56), goldMat).position.set(0, 5.44, 0);
      const canvas = document.createElement('canvas');
      canvas.width = 768;
      canvas.height = 432;
      const ctx = canvas.getContext('2d');
      const tex = track(new THREE.CanvasTexture(canvas));
      tex.colorSpace = THREE.SRGBColorSpace;
      const drawFace = (portraitImg?: HTMLImageElement) => {
        if (!ctx) return;
        const g = ctx.createLinearGradient(0, 0, 768, 432);
        g.addColorStop(0, '#071022');
        g.addColorStop(0.55, '#0F2557');
        g.addColorStop(1, '#1E40AF');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 768, 432);
        // Bright gold top banner & accent frame
        ctx.fillStyle = '#F5C518';
        ctx.fillRect(0, 0, 768, 22);
        ctx.fillRect(0, 416, 768, 16);
        // Right showcase glow behind Tutor Edina portrait
        const rad = ctx.createRadialGradient(596, 218, 24, 596, 218, 170);
        rad.addColorStop(0, 'rgba(245,197,24,0.45)');
        rad.addColorStop(1, 'rgba(245,197,24,0)');
        ctx.fillStyle = rad;
        ctx.fillRect(420, 30, 340, 370);
        // Status pill
        ctx.fillStyle = '#16A34A';
        ctx.beginPath();
        ctx.roundRect(34, 46, 228, 44, 12);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '900 21px system-ui, sans-serif';
        ctx.fillText(pillText, 50, 75);
        // Bold Tutor Edina headline
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '900 44px system-ui, sans-serif';
        ctx.fillText(headlineTop, 34, 158);
        ctx.fillStyle = '#F5C518';
        ctx.font = '900 48px system-ui, sans-serif';
        ctx.fillText(headlineGold, 34, 218);
        // Subtitle pill bar
        ctx.fillStyle = 'rgba(255,255,255,0.14)';
        ctx.beginPath();
        ctx.roundRect(34, 256, 396, 62, 12);
        ctx.fill();
        ctx.fillStyle = '#F8FAFC';
        ctx.font = '800 21px system-ui, sans-serif';
        ctx.fillText(subLine, 48, 294);
        ctx.fillStyle = '#F5C518';
        ctx.font = '900 20px system-ui, sans-serif';
        ctx.fillText('EDVOURA · TUTOR EDINA LIVE', 34, 370);
        if (portraitImg) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(598, 216, 122, 0, Math.PI * 2);
          ctx.closePath();
          ctx.clip();
          ctx.drawImage(portraitImg, 476, 94, 244, 244);
          ctx.restore();
          ctx.strokeStyle = '#F5C518';
          ctx.lineWidth = 10;
          ctx.beginPath();
          ctx.arc(598, 216, 122, 0, Math.PI * 2);
          ctx.stroke();
        }
        tex.needsUpdate = true;
      };
      drawFace();
      const img = new Image();
      img.onload = () => drawFace(img);
      img.src = '/images/avatars/tutor-edina.jpg';
      const faceMat = track(new THREE.MeshBasicMaterial({ map: tex }));
      const front = new THREE.Mesh(track(new THREE.PlaneGeometry(5.04, 2.82)), faceMat);
      front.position.set(0, 3.75, 0.21);
      const back = new THREE.Mesh(track(new THREE.PlaneGeometry(5.04, 2.82)), faceMat);
      back.position.set(0, 3.75, -0.21);
      back.rotation.y = Math.PI;
      grp.add(front, back);
      scene.add(grp);
    };
    buildEdinaBillboard(
      -7.8,
      36.5,
      0.18,
      1.68,
      'Learn Live With',
      'Tutor Edina Today!',
      'Grades 1–12 · 1-on-1 & Pod Trials',
      'ADMISSIONS OPEN',
    );
    buildEdinaBillboard(
      -5.8,
      2.2,
      Math.PI / 5,
      1.38,
      'Good morning,',
      'Edvoura Scholars!',
      'Tutor Edina · Live Studio',
      'LIVE CLASSROOM',
    );

    // Stream heavy surrounding city skyline & outer foliage right after Frame 1 paints
    let neighborhoodTimerId = 0;
    const populateOuterNeighborhood = () => {
    const bgDummy = new THREE.Object3D();
    // Instanced Community Houses & Distant City Skyline Blocks (Hundreds of buildings, minimal GPU cost!)
    type TownBuilding = { x: number; z: number; w: number; h: number; d: number; wallHex: string; roofHex: string; isHouse: boolean; rot: number };
    const townBuildings: TownBuilding[] = [];
    const houseWalls = ['#F5F0E6', '#EAE4D7', '#DFECEA', '#F2E7D8', '#E4E9F2'];
    const houseRoofs = ['#C2593F', '#334155', '#0F766E', '#B45309', '#4338CA'];
    const cityBlocks = ['#CBD5E1', '#D8DEE9', '#E2E8F0', '#C7D2DE', '#D4D9E2'];

    const isInsideRoadOrCampus = (bx: number, bz: number, pad = 7.6) => {
      // Keep school grounds, 4-sided perimeter ring roads, East Sports Complex, Utility & West Crane strictly clear
      if (bx > -76 && bx < 80 && bz > -66 && bz < 56) return true;
      // Central Gate Feeder Road
      if (Math.abs(bx) < 12 && bz > 34) return true;
      // North Riverfront Canal
      if (bx > -96 && bx < 96 && bz > -82 && bz < -62) return true;
      // Outer Avenue Grid clearances
      for (const rz of [82, 126, -94, -138]) {
        if (Math.abs(bz - rz) < pad) return true;
      }
      for (const rx of [-86, 86, -132, 132]) {
        if (Math.abs(bx - rx) < pad) return true;
      }
      return false;
    };

    let seedIdx = 0;
    const pseudo = (n: number) => {
      const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
      return s - Math.floor(s);
    };

    for (let gx = -168; gx <= 168; gx += 19) {
      for (let gz = -168; gz <= 168; gz += 19) {
        const jx = gx + (pseudo(seedIdx) - 0.5) * 4.5;
        const jz = gz + (pseudo(seedIdx + 1) - 0.5) * 4.5;
        seedIdx += 3;
        if (isInsideRoadOrCampus(jx, jz, 7.2)) continue;
        const radial = Math.hypot(jx, jz);
        if (radial < 52) continue;

        const isOuterSkyline = radial > 128 || (Math.abs(jx) > 124 && Math.abs(jz) > 95);
        if (isOuterSkyline) {
          const w = 8 + pseudo(seedIdx + 2) * 7.5;
          const d = 8 + pseudo(seedIdx + 3) * 7.5;
          const h = 10 + pseudo(seedIdx + 4) * 19;
          townBuildings.push({
            x: jx,
            z: jz,
            w,
            h,
            d,
            wallHex: cityBlocks[seedIdx % cityBlocks.length],
            roofHex: '#64748B',
            isHouse: false,
            rot: (Math.floor(pseudo(seedIdx + 5) * 4) * Math.PI) / 2,
          });
        } else {
          const w = 5.4 + pseudo(seedIdx + 2) * 3.0;
          const d = 4.6 + pseudo(seedIdx + 3) * 2.6;
          const h = 3.0 + pseudo(seedIdx + 4) * 2.2;
          townBuildings.push({
            x: jx,
            z: jz,
            w,
            h,
            d,
            wallHex: houseWalls[seedIdx % houseWalls.length],
            roofHex: houseRoofs[seedIdx % houseRoofs.length],
            isHouse: true,
            rot: (Math.floor(pseudo(seedIdx + 5) * 4) * Math.PI) / 2,
          });
        }
      }
    }

    if (townBuildings.length > 0) {
      const townWallGeo = track(new THREE.BoxGeometry(1, 1, 1));
      const townWallMat = track(new THREE.MeshLambertMaterial({ color: '#ffffff' }));
      const townWallInst = new THREE.InstancedMesh(townWallGeo, townWallMat, townBuildings.length);

      const townWinGeo = track(new THREE.BoxGeometry(1.02, 0.72, 1.02));
      const townWinInst = new THREE.InstancedMesh(townWinGeo, glassMat, townBuildings.length);

      const pitchedHomes = townBuildings.filter((b) => b.isHouse);
      const townRoofGeo = track(new THREE.ConeGeometry(0.78, 1, 4));
      const townRoofMat = track(new THREE.MeshLambertMaterial({ color: '#ffffff' }));
      const townRoofInst = new THREE.InstancedMesh(townRoofGeo, townRoofMat, Math.max(1, pitchedHomes.length));

      const tmpCol = new THREE.Color();
      townBuildings.forEach((b, i) => {
        bgDummy.position.set(b.x, 0.12 + b.h / 2, b.z);
        bgDummy.rotation.set(0, b.rot, 0);
        bgDummy.scale.set(b.w, b.h, b.d);
        bgDummy.updateMatrix();
        townWallInst.setMatrixAt(i, bgDummy.matrix);
        townWinInst.setMatrixAt(i, bgDummy.matrix);
        tmpCol.set(b.wallHex);
        townWallInst.setColorAt(i, tmpCol);
      });
      if (townWallInst.instanceColor) townWallInst.instanceColor.needsUpdate = true;

      pitchedHomes.forEach((b, i) => {
        bgDummy.position.set(b.x, 0.12 + b.h + 0.9, b.z);
        bgDummy.rotation.set(0, b.rot + Math.PI / 4, 0);
        bgDummy.scale.set(b.w * 1.06, 1.8, b.d * 1.06);
        bgDummy.updateMatrix();
        townRoofInst.setMatrixAt(i, bgDummy.matrix);
        tmpCol.set(b.roofHex);
        townRoofInst.setColorAt(i, tmpCol);
      });
      if (townRoofInst.instanceColor) townRoofInst.instanceColor.needsUpdate = true;
      townRoofInst.count = pitchedHomes.length;

      scene.add(townWallInst, townWinInst, townRoofInst);
    }

    // 6. INSTANCED TREES, STREETLAMPS & BENCHES (Ultra-Low Draw Calls)
    const treeCoords: Array<[number, number, number]> = [];
    const collidesTownBuilding = (tx: number, tz: number) =>
      townBuildings.some((b) => Math.abs(tx - b.x) < b.w * 0.72 + 1.8 && Math.abs(tz - b.z) < b.d * 0.72 + 1.8);

    for (let ring = 0; ring < 96; ring++) {
      const ang = (ring / 96) * Math.PI * 2;
      const rad = ring < 48 ? 52 + (ring % 3) * 6 : 92 + (ring % 4) * 14;
      const tx = Math.cos(ang) * rad;
      const tz = Math.sin(ang) * rad - 4;
      if (Math.abs(tx) < 10 && tz > 20) continue;
      if (tx > 42 && tx < 82 && tz > -2 && tz < 28) continue;
      if (Math.abs(tx + 46) < 6 || Math.abs(tx - 46) < 6 || Math.abs(tz - 47) < 6 || Math.abs(tz + 57) < 6) continue;
      if (tz > -80 && tz < -64 && tx > -96 && tx < 96) continue;
      if (collidesTownBuilding(tx, tz)) continue;
      treeCoords.push([tx, tz, 0.9 + (ring % 4) * 0.18]);
    }
    const innerTrees: Array<[number, number, number]> = [
      [-4.8, 43, 1.0], [4.8, 43, 1.0], [-4.8, 54, 1.05], [4.8, 54, 1.05], [-4.8, 66, 1.1], [4.8, 66, 1.1],
      [-14, 30, 1.0], [14, 30, 1.0], [-36, 20, 0.95], [36, 20, 0.95], [-36, 6, 1.0], [36, 6, 1.0],
      [-36, -12, 1.05], [36, -12, 1.05], [-5.5, 11, 0.9], [5.5, 11, 0.9], [-6.5, -2, 0.95], [6.5, -2, 0.95],
    ];
    const allTrees = [...treeCoords, ...innerTrees];
    const trunkGeo = track(new THREE.CylinderGeometry(0.14, 0.22, 1.5, 6));
    const trunkMat = track(new THREE.MeshLambertMaterial({ color: '#78350f' }));
    const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, allTrees.length);

    const canopyGeo = track(new THREE.IcosahedronGeometry(1.25, 1));
    const canopyMat = track(new THREE.MeshLambertMaterial({ color: '#4CA844' }));
    const deciduousList = allTrees.filter((_, idx) => idx % 3 !== 0);
    const canopyInst = new THREE.InstancedMesh(canopyGeo, canopyMat, deciduousList.length);

    const cypressGeo = track(new THREE.IcosahedronGeometry(1.15, 1));
    const cypressMat = track(new THREE.MeshLambertMaterial({ color: '#E09132' }));
    const cypressList = allTrees.filter((_, idx) => idx % 3 === 0);
    const cypressInst = new THREE.InstancedMesh(cypressGeo, cypressMat, cypressList.length);

    allTrees.forEach(([x, z, s], idx) => {
      bgDummy.position.set(x, 0.12 + 0.75 * s, z);
      bgDummy.rotation.set(0, 0, 0);
      bgDummy.scale.setScalar(s);
      bgDummy.updateMatrix();
      trunkInst.setMatrixAt(idx, bgDummy.matrix);
    });
    deciduousList.forEach(([x, z, s], idx) => {
      bgDummy.position.set(x, 0.12 + 2.2 * s, z);
      bgDummy.rotation.set(0, idx * 0.7, 0);
      bgDummy.scale.setScalar(s);
      bgDummy.updateMatrix();
      canopyInst.setMatrixAt(idx, bgDummy.matrix);
    });
    cypressList.forEach(([x, z, s], idx) => {
      bgDummy.position.set(x, 0.12 + 2.7 * s, z);
      bgDummy.rotation.set(0, 0, 0);
      bgDummy.scale.setScalar(s);
      bgDummy.updateMatrix();
      cypressInst.setMatrixAt(idx, bgDummy.matrix);
    });
    scene.add(trunkInst, canopyInst, cypressInst);
    };
    neighborhoodTimerId = window.setTimeout(() => {
      if (!disposed) populateOuterNeighborhood();
    }, 24);

    // Instanced Campus Streetlamps
    const lampCoords: Array<[number, number]> = [];
    for (let z = -34; z <= 32; z += 11) {
      lampCoords.push([-3.6, z], [3.6, z]);
    }
    const lampPoleInst = new THREE.InstancedMesh(track(new THREE.CylinderGeometry(0.06, 0.08, 3.2, 6)), darkSteelMat, lampCoords.length);
    const lampHeadMat = track(new THREE.MeshLambertMaterial({ color: '#fef08a', emissive: '#f59e0b', emissiveIntensity: 0.6 }));
    const lampHeadInst = new THREE.InstancedMesh(track(new THREE.SphereGeometry(0.22, 8, 8)), lampHeadMat, lampCoords.length);
    lampCoords.forEach(([lx, lz], i) => {
      dummy.position.set(lx, 1.75, lz);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      lampPoleInst.setMatrixAt(i, dummy.matrix);
      dummy.position.set(lx, 3.4, lz);
      dummy.updateMatrix();
      lampHeadInst.setMatrixAt(i, dummy.matrix);
    });
    scene.add(lampPoleInst, lampHeadInst);

    // 7. ANIMATED CAMPUS CROWD + INTERACTIVE OTS EXPLORER AVATAR
    const skinColors = ['#6b3e26', '#8d5524', '#c68642', '#e0ac69', '#f1c27d'];
    const jacketColors = ['#2563eb', '#0d9488', '#d97706', '#9333ea', '#e11d48', '#0284c7'];
    const trouserMat = track(new THREE.MeshLambertMaterial({ color: '#1e293b' }));

    type HumanRig = {
      root: THREE.Group;
      leftLeg: THREE.Object3D;
      rightLeg: THREE.Object3D;
      leftArm: THREE.Object3D;
      rightArm: THREE.Object3D;
    };

    const walkers: Array<
      HumanRig & {
        circuit: Array<[number, number]>;
        segLengths: number[];
        totalLen: number;
        speed: number;
        offset: number;
      }
    > = [];

    const createHuman = (i: number, isEducator = false, customJacket?: string): HumanRig => {
      const root = new THREE.Group();
      const sMat = track(new THREE.MeshLambertMaterial({ color: skinColors[i % skinColors.length] }));
      const topMat = track(
        new THREE.MeshLambertMaterial({
          color: customJacket ?? (isEducator ? '#f59e0b' : jacketColors[i % jacketColors.length]),
        }),
      );
      root.scale.setScalar(isEducator ? 1.24 : 1.06 + (i % 3) * 0.06);

      makeMesh(root, new THREE.CylinderGeometry(0.18, 0.16, 0.56, 7), topMat).position.y = 0.92;
      if (!isEducator) {
        makeMesh(root, new THREE.BoxGeometry(0.24, 0.34, 0.14), goldMat).position.set(0, 0.94, -0.18);
      }
      makeMesh(root, new THREE.SphereGeometry(0.14, 8, 8), sMat).position.y = 1.34;
      makeMesh(root, new THREE.SphereGeometry(0.145, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.52), trouserMat).position.y = 1.37;

      const leftLeg = new THREE.Group();
      leftLeg.position.set(-0.08, 0.64, 0);
      makeMesh(leftLeg, new THREE.CylinderGeometry(0.06, 0.05, 0.62, 6), trouserMat).position.y = -0.31;
      root.add(leftLeg);

      const rightLeg = new THREE.Group();
      rightLeg.position.set(0.08, 0.64, 0);
      makeMesh(rightLeg, new THREE.CylinderGeometry(0.06, 0.05, 0.62, 6), trouserMat).position.y = -0.31;
      root.add(rightLeg);

      const leftArm = new THREE.Group();
      leftArm.position.set(-0.22, 1.16, 0);
      makeMesh(leftArm, new THREE.CylinderGeometry(0.045, 0.04, 0.46, 6), topMat).position.y = -0.22;
      root.add(leftArm);

      const rightArm = new THREE.Group();
      rightArm.position.set(0.22, 1.16, 0);
      makeMesh(rightArm, new THREE.CylinderGeometry(0.045, 0.04, 0.46, 6), topMat).position.y = -0.22;
      root.add(rightArm);

      scene.add(root);
      return { root, leftLeg, rightLeg, leftArm, rightArm };
    };

    // Unidirectional obstacle-free pedestrian circuits (Central Promenade 100% open Gate -> North Lawn!)
    const walkCircuits: Array<{ points: Array<[number, number]>; count: number; speed: number }> = [
      {
        // Circuit A: Continuous Central Promenade Walkway (z = -46 .. +39, uninterrupted by any building or pond)
        points: [
          [-0.95, -45],
          [-0.95, 38],
          [0.95, 38],
          [0.95, -45],
        ],
        count: 8,
        speed: 1.4,
      },
      {
        // Circuit B: South Gate Forecourt Sidewalk (between Promenade, Adult Ed & Elementary Forecourt)
        points: [
          [-9.5, 26.8],
          [20.0, 26.8],
          [20.0, 28.6],
          [-9.5, 28.6],
        ],
        count: 4,
        speed: 1.25,
      },
      {
        // Circuit C: West Plaza Crosswalk Loop (between Staff/Admin and Central Promenade, clear of every building)
        points: [
          [-3.4, 15.8],
          [-16.0, 15.8],
          [-16.0, 17.4],
          [-3.4, 17.4],
        ],
        count: 4,
        speed: 1.2,
      },
    ];

    const WALKER_IDENTITY_CARDS: Array<{ label: string; avatar: string }> = [
      { label: 'Zara A.', avatar: '/images/avatars/avatar-female-glasses.jpg' },
      { label: 'Amara K.', avatar: '/images/avatars/avatar-girl-library.jpg' },
      { label: 'Timi U.', avatar: '/images/avatars/avatar-boy-curly.jpg' },
      { label: 'Halima O.', avatar: '/images/avatars/avatar-woman-scarf.jpg' },
      { label: 'Oghene O.', avatar: '/images/avatars/avatar-male-glasses.jpg' },
      { label: 'Bisi U.', avatar: '/images/avatars/avatar-woman-afro-pearls.jpg' },
      { label: 'Chidi M.', avatar: '/images/avatars/avatar-male-hoodie.jpg' },
    ];
    const walkerBadges: THREE.Sprite[] = [];
    const createWalkerBadgeSprite = (label: string, avatarUrl: string) => {
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 84;
      const ctx = canvas.getContext('2d');
      const tex = track(new THREE.CanvasTexture(canvas));
      tex.colorSpace = THREE.SRGBColorSpace;
      const drawBadge = (img?: HTMLImageElement) => {
        if (!ctx) return;
        ctx.clearRect(0, 0, 256, 84);
        // White pill name tag
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#060E1C';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(42, 18, 206, 48, 24);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#060E1C';
        ctx.font = '800 22px system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, 86, 43);
        // Circular portrait ring
        ctx.save();
        ctx.beginPath();
        ctx.arc(46, 42, 32, 0, Math.PI * 2);
        ctx.fillStyle = '#F5C518';
        ctx.fill();
        ctx.closePath();
        ctx.clip();
        if (img) {
          ctx.drawImage(img, 14, 10, 64, 64);
        } else {
          ctx.fillStyle = '#1E3A8A';
          ctx.fillRect(14, 10, 64, 64);
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '900 24px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(label.slice(0, 2).toUpperCase(), 46, 44);
        }
        ctx.restore();
        ctx.strokeStyle = '#060E1C';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(46, 42, 32, 0, Math.PI * 2);
        ctx.stroke();
        tex.needsUpdate = true;
      };
      drawBadge();
      const badgeImg = new Image();
      badgeImg.onload = () => drawBadge(badgeImg);
      badgeImg.src = avatarUrl;
      const mat = track(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
      const sprite = new THREE.Sprite(mat);
      sprite.scale.set(2.7, 0.9, 1);
      sprite.position.set(0, 2.15, 0);
      sprite.renderOrder = 6;
      return sprite;
    };

    let walkerIdx = 0;
    for (const cfg of walkCircuits) {
      const segLengths: number[] = [];
      let totalLen = 0;
      for (let s = 0; s < cfg.points.length; s++) {
        const [ax, az] = cfg.points[s];
        const [bx, bz] = cfg.points[(s + 1) % cfg.points.length];
        const len = Math.hypot(bx - ax, bz - az);
        segLengths.push(len);
        totalLen += len;
      }
      for (let k = 0; k < cfg.count; k++) {
        // Walkers on circuits are exclusively campus students; faculty stay stationed at welcome gate & hubs
        const rig = createHuman(walkerIdx, false);
        if (walkerIdx % 2 === 0) {
          const identity = WALKER_IDENTITY_CARDS[(walkerIdx / 2) % WALKER_IDENTITY_CARDS.length];
          const badge = createWalkerBadgeSprite(identity.label, identity.avatar);
          rig.root.add(badge);
          walkerBadges.push(badge);
        }
        const offset = (k / cfg.count) * totalLen;
        rig.root.position.set(cfg.points[0][0], 0.2, cfg.points[0][1]);
        walkers.push({
          ...rig,
          circuit: cfg.points,
          segLengths,
          totalLen,
          speed: cfg.speed,
          offset,
        });
        walkerIdx++;
      }
    }

    // Welcoming Faculty Greeters stationed inside the South Entrance Gate
    const gateGreeters: Array<{ x: number; z: number; label: string; avatar: string; jacket: string; rotY: number }> = [
      { x: -2.6, z: 39.2, label: 'Tutor Edina', avatar: '/images/avatars/tutor-edina.jpg', jacket: '#f59e0b', rotY: 0.25 },
      { x: 2.6, z: 39.2, label: 'Mr. Akinola', avatar: '/images/avatars/avatar-mentor-tech.jpg', jacket: '#1e3a8a', rotY: -0.25 },
    ];
    gateGreeters.forEach((greeter, gi) => {
      const gRig = createHuman(gi + 1, true, greeter.jacket);
      gRig.root.position.set(greeter.x, 0.22, greeter.z);
      gRig.root.rotation.y = greeter.rotY;
      gRig.rightArm.rotation.x = -0.55;
      const gBadge = createWalkerBadgeSprite(greeter.label, greeter.avatar);
      gRig.root.add(gBadge);
      walkerBadges.push(gBadge);
    });

    // Active Football Players (6) with Home Formations, Plus Track Runners (4) & Basketball Players (4)
    const footballSlots: Array<[number, number, boolean]> = [
      [-3.1, 0.0, true],   // 0: Gold Sweeper/Keeper
      [-1.3, -1.2, true],  // 1: Gold Left Wing
      [-1.1, 1.25, true],  // 2: Gold Right Striker
      [3.1, 0.0, false],   // 3: Green Keeper
      [1.3, 1.2, false],   // 4: Green Left Wing
      [1.1, -1.25, false], // 5: Green Right Striker
    ];
    const footballPlayers: Array<{ rig: HumanRig; baseX: number; baseZ: number; teamA: boolean; phase: number }> = [];
    for (let i = 0; i < footballSlots.length; i++) {
      const [lx, lz, isTeamA] = footballSlots[i];
      const rig = createHuman(i, false, isTeamA ? '#F5C518' : '#15803D');
      rig.root.scale.setScalar(0.86);
      rig.root.position.set(64 + lx, 0.25, 12 + lz);
      footballPlayers.push({
        rig,
        baseX: lx,
        baseZ: lz,
        teamA: isTeamA,
        phase: i * 1.1,
      });
    }

    const trackRunners: Array<{ rig: HumanRig; phase: number; speed: number }> = [];
    for (let i = 0; i < 4; i++) {
      const rig = createHuman(i + 2, false, i % 2 === 0 ? '#E11D48' : '#2563EB');
      rig.root.scale.setScalar(0.86);
      rig.root.position.set(64, 0.22, 12);
      trackRunners.push({
        rig,
        phase: (i / 4) * Math.PI * 2,
        speed: 0.36, // unified speed so runners never collide on the oval track
      });
    }

    const basketballSlots: Array<[number, number, boolean]> = [
      [-1.55, -0.85, true],  // 0: Orange Guard West
      [-0.75, 0.95, true],   // 1: Orange Forward West
      [1.55, 0.85, false],   // 2: Sky Guard East
      [0.75, -0.95, false],  // 3: Sky Forward East
    ];
    const basketballPlayers: Array<{ rig: HumanRig; baseX: number; baseZ: number; teamA: boolean; phase: number }> = [];
    for (let i = 0; i < basketballSlots.length; i++) {
      const [bx, bz, isTeamA] = basketballSlots[i];
      const rig = createHuman(i + 4, false, isTeamA ? '#EA580C' : '#0EA5E9');
      rig.root.scale.setScalar(0.86);
      rig.root.position.set(10.8 + bx, 0.33, -4.5 + bz);
      basketballPlayers.push({
        rig,
        baseX: bx,
        baseZ: bz,
        teamA: isTeamA,
        phase: i * 1.45,
      });
    }

    // Quad clusters safely standing off walkways
    for (const [cx, cz, ang] of [
      [-2.2, 5.2, 0.8], [-1.7, 5.8, -2.1], [2.4, 3.0, 2.2], [1.9, 2.4, -0.8],
      [-32, -21, 0], [-30, -23, 3.1], [31, -25, 1.2], [33, -27, -1.6],
    ] as Array<[number, number, number]>) {
      const p = createHuman(Math.round(Math.abs(cx * 3)), false);
      p.root.position.set(cx, 0.25, cz);
      p.root.rotation.y = ang;
    }

    // OTS Explorer Avatar (walkable with WASD / Arrow keys or auto-tour)
    const explorerRig = createHuman(2, false);
    explorerRig.root.position.set(0.3, 0.22, 22);
    explorerRig.root.rotation.y = Math.PI;
    const keysPressed = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => keysPressed.add(e.key.toLowerCase());
    const onKeyUp = (e: KeyboardEvent) => keysPressed.delete(e.key.toLowerCase());
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    // 8. CINEMATIC STORY SPLINE (Elevated Architectural Flythrough -> Never dips to foundations, finishes cleanly above Entrance Gate!)
    const camSpline = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-18, 25, 62),    // A: Entry — Surrounding Community, Gate & Elementary L-Wing
      new THREE.Vector3(24, 18.5, 36),   // B: Elementary Portico & IGCSE Prep Hall (rooftop perspective)
      new THREE.Vector3(-16, 17.5, 18),  // C: Junior School U-Wing Courtyard & Central Quad
      new THREE.Vector3(36, 20.5, -18),  // D: Library, STEM Lab, WAEC Trophy & East Athletic Stadium
      new THREE.Vector3(-32, 18.5, -6),  // E: Staff Quarters, Admin Clock Tower & Future STEM Crane
      new THREE.Vector3(16, 17.5, 42),   // F: Central Promenade, Walkers, Buses & Edina Admissions Billboard
      new THREE.Vector3(-6, 15.5, 68),   // G: Sweeping Gate Arrival framing whole entrance + surrounding neighborhood
    ]);
    const lookSpline = new THREE.CatmullRomCurve3([
      new THREE.Vector3(4, 2.5, 8),
      new THREE.Vector3(14, 2.5, 10),
      new THREE.Vector3(-12, 2.5, -8),
      new THREE.Vector3(14, 2.2, -16),
      new THREE.Vector3(-18, 2.5, 2),
      new THREE.Vector3(0, 2.4, 20),
      new THREE.Vector3(0, 3.0, 32),
    ]);
    const fovCurve = [44, 41, 42, 44, 42, 42, 45];

    // Closed Seamless Aerial Drone Auto-Tour Spline (Sweeps gently around entire school compound, Sports Annex & surrounding city)
    const ambientCamSpline = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-22, 32, 74),   // Hero start over South Ring Blvd, Houses & Main Gate
        new THREE.Vector3(44, 28, 62),    // Glide past Yellow Buses, Elementary & East Sports Stadium
        new THREE.Vector3(74, 28, 8),     // Sweep past East Sports Complex & Senior High Academy
        new THREE.Vector3(38, 30, -72),   // Rise over River Bridges, WAEC Trophy & Science Atom
        new THREE.Vector3(-42, 29, -64),  // Pass over Grand Library & Future STEM Crane
        new THREE.Vector3(-68, 28, 12),   // Glide past West Ring Blvd, Junior Courtyard & Staff Quarters
        new THREE.Vector3(-52, 29, 58),   // Sweep past Admin Clock Tower & Edina Gate Billboard
      ],
      true,
      'catmullrom',
      0.5,
    );
    const ambientLookSpline = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(5, 1.5, 0),
        new THREE.Vector3(9, 2.0, 6),
        new THREE.Vector3(8, 2.2, -6),
        new THREE.Vector3(0, 2.0, -14),
        new THREE.Vector3(-8, 2.0, -12),
        new THREE.Vector3(-6, 2.0, 0),
        new THREE.Vector3(0, 1.8, 6),
      ],
      true,
      'catmullrom',
      0.5,
    );

    // Mouse Parallax + Drag-to-Orbit + Touch-Swipe + Wheel Zoom (No scrollbar needed!)
    let pointerNormX = 0;
    let pointerNormY = 0;
    let dragYaw = 0;
    let dragPitch = 0;
    let zoomDelta = 0;
    let isDragging = false;
    let downPtrX = 0;
    let downPtrY = 0;
    let lastPtrX = 0;
    let lastPtrY = 0;
    let dragMoved = false;
    let lastInteractMs = 0;

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const complexMap = new Map(CAMPUS_COMPLEXES.map((c) => [c.id, c]));
    const gradeMap = new Map(SCHOOL_GRADES.map((g) => [g.id, g]));
    const facilityMap = new Map(CAMPUS_FACILITIES.map((f) => [f.id, f]));
    const plotMap = new Map(STUDENT_LAND_PLOTS.map((p) => [p.id, p]));

    const pickTarget = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      const data = hits[0]?.object?.userData;
      if (data?.complexId && complexMap.has(data.complexId)) return { kind: 'complex' as const, complex: complexMap.get(data.complexId)! };
      if (data?.gradeId && gradeMap.has(data.gradeId)) return { kind: 'grade' as const, grade: gradeMap.get(data.gradeId)! };
      if (data?.facilityId && facilityMap.has(data.facilityId)) return { kind: 'facility' as const, facility: facilityMap.get(data.facilityId)! };
      if (data?.plotId && plotMap.has(data.plotId)) return { kind: 'plot' as const, plot: plotMap.get(data.plotId)! };
      return null;
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || e.target !== renderer.domElement) return;
      isDragging = true;
      dragMoved = false;
      downPtrX = e.clientX;
      downPtrY = e.clientY;
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;
    };

    let lastHoverMs = 0;
    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      pointerNormX = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
      pointerNormY = (e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;

      if (isDragging) {
        const dx = e.clientX - lastPtrX;
        const dy = e.clientY - lastPtrY;
        if (!dragMoved && Math.hypot(e.clientX - downPtrX, e.clientY - downPtrY) > 6) {
          dragMoved = true;
          onUserInteractRef.current?.();
        }
        lastInteractMs = performance.now();
        dragYaw -= dx * 0.0055;
        dragPitch = Math.max(-0.45, Math.min(0.65, dragPitch + dy * 0.004));
        lastPtrX = e.clientX;
        lastPtrY = e.clientY;
        return;
      }

      if (e.target !== renderer.domElement) {
        onHoverRef.current?.(null);
        return;
      }

      const now = performance.now();
      if (now - lastHoverMs < 48) return;
      lastHoverMs = now;
      const hit = pickTarget(e.clientX, e.clientY);
      renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
      if (!hit) onHoverRef.current?.(null);
      else if (hit.kind === 'complex') onHoverRef.current?.({ kind: 'complex', complex: hit.complex, pos: { x: e.clientX, y: e.clientY } });
      else if (hit.kind === 'grade') onHoverRef.current?.({ kind: 'grade', grade: hit.grade, pos: { x: e.clientX, y: e.clientY } });
      else if (hit.kind === 'facility') onHoverRef.current?.({ kind: 'facility', facility: hit.facility, pos: { x: e.clientX, y: e.clientY } });
      else onHoverRef.current?.({ kind: 'plot', plot: hit.plot, pos: { x: e.clientX, y: e.clientY } });
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        isDragging = false;
        return;
      }
      const movedDist = Math.hypot(e.clientX - downPtrX, e.clientY - downPtrY);
      if (isDragging && !dragMoved && movedDist <= 6 && e.target === renderer.domElement) {
        const hit = pickTarget(e.clientX, e.clientY);
        if (hit?.kind === 'complex') onSelectComplexRef.current?.(hit.complex);
        else if (hit?.kind === 'grade') onSelectGradeRef.current?.(hit.grade);
        else if (hit?.kind === 'facility') onSelectFacilityRef.current?.(hit.facility);
        else if (hit?.kind === 'plot') onSelectPlotRef.current?.(hit.plot);
      }
      isDragging = false;
    };

    let cachedMaxScroll = 1;
    const refreshMaxScroll = () => {
      cachedMaxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
    };

    // Mobile-first touch handler: vertical swipes scroll page cleanly at 60fps without fighting or halting orbit; horizontal swipes orbit smoothly; quick taps select buildings
    let touchStartX = 0;
    let touchStartY = 0;
    let lastTouchX = 0;
    let lastTouchY = 0;
    let touchAxis: 'pending' | 'scroll' | 'orbit' = 'pending';
    const handleTouchStart = (e: TouchEvent) => {
      refreshMaxScroll();
      if (e.touches.length === 1) {
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
        lastTouchX = touchStartX;
        lastTouchY = touchStartY;
        touchAxis = 'pending';
      }
    };
    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const cx = e.touches[0].clientX;
      const cy = e.touches[0].clientY;
      const dx = cx - lastTouchX;
      const dy = cy - lastTouchY;
      const totalDx = Math.abs(cx - touchStartX);
      const totalDy = Math.abs(cy - touchStartY);

      if (touchAxis === 'pending' && (totalDx > 5 || totalDy > 5)) {
        touchAxis = totalDx > totalDy * 1.25 ? 'orbit' : 'scroll';
      }

      if (touchAxis === 'orbit') {
        isDragging = true;
        onUserInteractRef.current?.();
        lastInteractMs = performance.now();
        dragYaw -= dx * 0.007;
        dragPitch = Math.max(-0.4, Math.min(0.6, dragPitch + dy * 0.0035));
      }
      lastTouchX = cx;
      lastTouchY = cy;
    };
    const handleTouchEnd = (e: TouchEvent) => {
      const wasPendingTap = touchAxis === 'pending' && e.changedTouches.length === 1;
      isDragging = false;
      touchAxis = 'pending';
      if (wasPendingTap && e.target === renderer.domElement) {
        const touch = e.changedTouches[0];
        if (Math.hypot(touch.clientX - touchStartX, touch.clientY - touchStartY) <= 10) {
          const hit = pickTarget(touch.clientX, touch.clientY);
          if (hit?.kind === 'complex') onSelectComplexRef.current?.(hit.complex);
          else if (hit?.kind === 'grade') onSelectGradeRef.current?.(hit.grade);
          else if (hit?.kind === 'facility') onSelectFacilityRef.current?.(hit.facility);
          else if (hit?.kind === 'plot') onSelectPlotRef.current?.(hit.plot);
        }
      }
    };

    const handleWheel = (e: WheelEvent) => {
      // Allow normal page scroll, and gently zoom when Shift/Ctrl or in non-story camera views
      if (angleRef.current !== 'story' || e.ctrlKey) {
        zoomDelta = Math.max(-22, Math.min(48, zoomDelta + e.deltaY * 0.025));
      }
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerup', handlePointerUp);
    dom.addEventListener('touchstart', handleTouchStart, { passive: true });
    dom.addEventListener('touchmove', handleTouchMove, { passive: true });
    dom.addEventListener('touchend', handleTouchEnd, { passive: true });
    window.addEventListener('wheel', handleWheel, { passive: true });
    window.visualViewport?.addEventListener('resize', refreshMaxScroll);

    let targetProgress = 0;
    let currentProgress = 0;
    let rafId = 0;
    let paceTimerId = 0;
    let disposed = false;
    let paused = false;

    const currentLookAt = new THREE.Vector3(-4, 2.4, 10);
    const tmpPos = new THREE.Vector3();
    const tmpLook = new THREE.Vector3();

    const updateTargetScroll = () => {
      const scrollTop = Math.max(window.scrollY || 0, document.documentElement.scrollTop || 0, document.body.scrollTop || 0);
      targetProgress = Math.min(Math.max(scrollTop / cachedMaxScroll, 0), 1);
      onScrollProgressRef.current?.(targetProgress);
      onHoverRef.current?.(null);
    };

    const handleResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      refreshMaxScroll();
      updateTargetScroll();
    };

    refreshMaxScroll();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(refreshMaxScroll) : null;
    ro?.observe(document.documentElement);

    const clock = new THREE.Clock();
    let elapsed = 0;
    let lastCutawayKey: string | null = null;
    let lastDuskFactor = -1;
    let signaledReady = false;
    let lastProjKey = '';
    let lastProjMs = 0;
    const projVec = new THREE.Vector3();

    resetOrbitRef.current = () => {
      dragYaw = 0;
      dragPitch = 0;
      zoomDelta = 0;
    };

    if (cameraControlCallbackRef.current) {
      cameraControlCallbackRef.current.current = {
        zoomBy: (delta: number) => {
          onUserInteractRef.current?.();
          lastInteractMs = performance.now();
          zoomDelta = Math.max(-20, Math.min(44, zoomDelta + delta));
        },
        rotateBy: (yawDelta: number) => {
          onUserInteractRef.current?.();
          lastInteractMs = performance.now();
          dragYaw += yawDelta;
        },
        resetView: () => {
          dragYaw = 0;
          dragPitch = 0;
          zoomDelta = 0;
        },
      };
    }

    const WAYPOINT_COMPLEX_IDS = [
      'elementary-complex',
      'junior-complex',
      'senior-complex',
      'igcse-prep',
      'waec-prep',
      'adult-education',
      'staff-quarters',
      'library-centre',
      'science-lab',
      'admin-hall',
    ];
    const waypointConfigs = [
      ...WAYPOINT_COMPLEX_IDS.map((cid) => complexMap.get(cid))
        .filter((c): c is CampusComplex => Boolean(c))
        .map((c) => ({
          id: c.id,
          label: c.shortLabel,
          subtitle: c.wingBadge,
          accentColor: c.accentColor,
          anchor: new THREE.Vector3(
            c.position.x,
            c.id === 'senior-complex' ? 6.6 : c.id === 'admin-hall' ? 8.6 : 5.6,
            c.position.z,
          ),
        })),
      ...['sports-pitch', 'basketball-court', 'gaming-arena', 'vr-lab']
        .map((fid) => facilityMap.get(fid))
        .filter((f): f is CampusFacility => Boolean(f))
        .map((f) => ({
          id: f.id,
          label: f.shortLabel,
          subtitle: f.category,
          accentColor: f.accentColor,
          anchor: new THREE.Vector3(f.position.x, f.id === 'sports-pitch' || f.id === 'basketball-court' ? 3.2 : 4.8, f.position.z),
        })),
    ];

    const animate = () => {
      if (disposed || paused) {
        rafId = 0;
        return;
      }
      const frameStart = performance.now();

      const dt = Math.min(clock.getDelta(), 0.1);
      if (autoTourRef.current || !reducedRef.current) elapsed += dt;

      const isMobileView = window.innerWidth < 768;
      const scrollDamp = reducedRef.current ? 1 : 1 - Math.exp((isMobileView ? -24 : -16) * dt);
      const camDamp = reducedRef.current ? 1 : 1 - Math.exp((isMobileView ? -15 : -12) * dt);
      currentProgress += (targetProgress - currentProgress) * scrollDamp;

      // Update OTS explorer avatar (WASD / Arrows or gentle auto-walk in OTS mode)
      const angleMode = angleRef.current;
      if (angleMode === 'ots') {
        let moveZ = 0;
        let turn = 0;
        if (keysPressed.has('w') || keysPressed.has('arrowup')) moveZ += 1;
        if (keysPressed.has('s') || keysPressed.has('arrowdown')) moveZ -= 1;
        if (keysPressed.has('a') || keysPressed.has('arrowleft')) turn += 1;
        if (keysPressed.has('d') || keysPressed.has('arrowright')) turn -= 1;

        if (moveZ === 0 && turn === 0 && !reducedRef.current) {
          // Gentle automatic stroll along central promenade if user isn't pressing keys
          explorerRig.root.position.z = Math.sin(elapsed * 0.22) * 24;
          explorerRig.root.rotation.y = Math.cos(elapsed * 0.22) > 0 ? 0 : Math.PI;
        } else {
          explorerRig.root.rotation.y += turn * 2.2 * dt;
          explorerRig.root.position.x += Math.sin(explorerRig.root.rotation.y) * moveZ * 6 * dt;
          explorerRig.root.position.z += Math.cos(explorerRig.root.rotation.y) * moveZ * 6 * dt;
        }
        const sw = Math.sin(elapsed * 6.0) * 0.5;
        explorerRig.leftLeg.rotation.x = sw;
        explorerRig.rightLeg.rotation.x = -sw;
      }

      // Compute targeted building position for Dollhouse / Audience Switcher fly-to
      const selComplex = focusedComplexRef.current ? complexMap.get(focusedComplexRef.current) : null;
      const selGrade = selectedGradeRef.current ? gradeMap.get(selectedGradeRef.current) : null;
      const selFac = selectedFacilityRef.current ? facilityMap.get(selectedFacilityRef.current) : null;
      const selPlot = selectedPlotRef.current ? plotMap.get(selectedPlotRef.current) : null;
      const targetKey = selComplex?.id ?? selGrade?.id ?? selFac?.id ?? selPlot?.id ?? null;

      let focusX = -10.5;
      let focusZ = 4;
      if (selComplex) {
        focusX = selComplex.position.x;
        focusZ = selComplex.position.z;
      } else if (selGrade) {
        const gp =
          CAMPUS_COMPLEXES.find((c) => c.gradeNumbers.includes(selGrade.gradeNumber))?.position ??
          { x: -21, z: 12 };
        focusX = gp.x;
        focusZ = gp.z;
      } else if (selFac) {
        focusX = selFac.position.x;
        focusZ = selFac.position.z;
      } else if (selPlot) {
        focusX = selPlot.position.x;
        focusZ = selPlot.position.z;
      }

      // Dynamic interior cutaway when inspecting a public building/facility/plot
      const activeCutawayKey =
        selComplex ? null : (targetKey ?? (angleMode === 'dollhouse' ? 'gaming-arena' : null));
      if (activeCutawayKey !== lastCutawayKey) {
        lastCutawayKey = activeCutawayKey;
        roofCutawayMap.forEach((entry, key) => {
          const shouldHide = activeCutawayKey === key && !entry.isPrivate;
          entry.roofGroup.visible = !shouldHide;
        });
      }

      // Compute Desired Camera Position, LookAt, and FOV automatically
      const baseMobileBoost = window.innerWidth < 768 ? 8 : 0;
      const segF = currentProgress * (fovCurve.length - 1);
      const segIdx = Math.min(fovCurve.length - 2, Math.floor(segF));
      const segT = segF - segIdx;
      let desiredFov = fovCurve[segIdx] * (1 - segT) + fovCurve[segIdx + 1] * segT + baseMobileBoost;

      if (angleMode === 'birdseye') {
        desiredFov = 54 + baseMobileBoost * 0.4;
        tmpLook.set(0, 1, -12);
        tmpPos.set(22, 104 + zoomDelta * 1.5, 92 + zoomDelta * 1.0);
      } else if (angleMode === 'drone') {
        desiredFov = 46 + baseMobileBoost;
        tmpLook.set(0, 2, -2);
        tmpPos.set(28, 30 + zoomDelta * 0.7, 56 + zoomDelta * 0.5);
      } else if (angleMode === 'panorama') {
        desiredFov = 62 + baseMobileBoost;
        tmpLook.set(4, 4, -8);
        tmpPos.set(-46, 15, 50);
      } else if (angleMode === 'isometric') {
        desiredFov = 40 + baseMobileBoost;
        tmpLook.set(0, 2, -4);
        tmpPos.set(42, 36 + zoomDelta * 0.6, 42);
      } else if (angleMode === 'terrace') {
        desiredFov = 48 + baseMobileBoost;
        tmpLook.set(0, 1.5, 2);
        tmpPos.set(12, 10.5, 19);
      } else if (angleMode === 'dollhouse') {
        desiredFov = 44 + baseMobileBoost;
        tmpLook.set(focusX, 1.8, focusZ);
        tmpPos.set(focusX + 8.5, 9.0, focusZ + 9.0);
      } else if (angleMode === 'ots') {
        desiredFov = 58 + baseMobileBoost;
        const yaw = explorerRig.root.rotation.y;
        tmpLook.set(
          explorerRig.root.position.x + Math.sin(yaw) * 6,
          1.4,
          explorerRig.root.position.z + Math.cos(yaw) * 6,
        );
        tmpPos.set(
          explorerRig.root.position.x - Math.sin(yaw) * 3.5,
          2.2,
          explorerRig.root.position.z - Math.cos(yaw) * 3.5,
        );
      } else if (angleMode === 'eyelevel') {
        desiredFov = 58 + baseMobileBoost;
        tmpLook.set(0, 2.2, -16);
        tmpPos.set(2.4, 1.7, 26);
      } else if (angleMode === 'lowangle') {
        desiredFov = 52 + baseMobileBoost;
        tmpLook.set(4, 11.5, 8);
        tmpPos.set(12, 0.6, 28);
      } else if (selComplex && angleMode === 'story') {
        // Architectural hero fly-up in front of selected complex entrance
        desiredFov = 40 + baseMobileBoost;
        tmpLook.set(focusX, 2.4, focusZ);
        const sideSign = focusX >= 0 ? -1 : 1;
        tmpPos.set(focusX + sideSign * 9.5, 10.5, focusZ + 17.5);
      } else if (selFac?.id === 'sports-pitch' && angleMode === 'story') {
        desiredFov = 42 + baseMobileBoost;
        tmpLook.set(64.0, 1.4, 12.0);
        tmpPos.set(52.0, 12.5, 30.0);
      } else if (selFac?.id === 'basketball-court' && angleMode === 'story') {
        desiredFov = 42 + baseMobileBoost;
        tmpLook.set(10.8, 1.2, -4.5);
        tmpPos.set(17.5, 8.8, 3.8);
      } else if (targetKey && angleMode === 'story') {
        desiredFov = 42 + baseMobileBoost;
        // Shift lookAt slightly right so the zoomed building sits unobstructed left of the side card
        tmpLook.set(focusX + 2.4, 2.2, focusZ);
        tmpPos.set(focusX + (focusX < 0 ? 7.5 : -7.5), 8.2, focusZ + 12.5);
      } else if (autoTourRef.current && !isDragging && performance.now() - lastInteractMs > 1800 && currentProgress < 0.045) {
        // Seamless closed-loop aerial drone tour around all complexes when un-scrolled (~31s calm campus orbit)
        const tourT = (elapsed * 0.036) % 1;
        desiredFov = 42 + baseMobileBoost;
        ambientCamSpline.getPointAt(tourT, tmpPos);
        ambientLookSpline.getPointAt(tourT, tmpLook);
      } else {
        camSpline.getPointAt(currentProgress, tmpPos);
        lookSpline.getPointAt(currentProgress, tmpLook);
        if (autoTourRef.current && !isDragging && performance.now() - lastInteractMs > 1500) {
          tmpPos.x += Math.sin(elapsed * 0.28) * 1.8;
          tmpPos.y += Math.cos(elapsed * 0.22) * 0.55;
        }
      }

      // Apply subtle pointer parallax + user drag-orbit + automatic continuous Campus/Eagle Orbit + zoom scaling
      if (angleMode !== 'ots') {
        const dx = tmpPos.x - tmpLook.x;
        const dz = tmpPos.z - tmpLook.z;
        const eagleAutoYaw = angleMode === 'birdseye' && autoTourRef.current && !isDragging ? elapsed * 0.11 : 0;
        const storyOrbitYaw =
          angleMode === 'story' && autoTourRef.current && !isDragging && !targetKey && currentProgress >= 0.045
            ? Math.sin(elapsed * 0.22) * 0.32
            : 0;
        const totalYaw = dragYaw + eagleAutoYaw + storyOrbitYaw + (isDragging || angleMode === 'birdseye' ? 0 : pointerNormX * 0.06);
        const cosY = Math.cos(totalYaw);
        const sinY = Math.sin(totalYaw);
        const zoomScale = angleMode === 'birdseye' || angleMode === 'drone' ? 1 : Math.max(0.58, Math.min(1.85, 1 + zoomDelta * 0.02));
        tmpPos.x = tmpLook.x + (dx * cosY - dz * sinY) * zoomScale;
        tmpPos.z = tmpLook.z + (dx * sinY + dz * cosY) * zoomScale;
        tmpPos.y = Math.max(1.2, (tmpPos.y - tmpLook.y) * zoomScale + tmpLook.y + (dragPitch * 18 - (isDragging || angleMode === 'birdseye' ? 0 : pointerNormY * 1.2)));
      }

      if (Math.abs(desiredFov - camera.fov) > 0.02) {
        camera.fov += (desiredFov - camera.fov) * camDamp;
        camera.updateProjectionMatrix();
      }
      currentLookAt.lerp(tmpLook, camDamp);
      camera.position.lerp(tmpPos, camDamp);
      camera.lookAt(currentLookAt);

      // Dusk / Daylight Transition (skip redundant uniform/material math when static)
      const duskFactor =
        forceDuskRef.current === true
          ? 1
          : forceDuskRef.current === false
          ? 0
          : Math.min(Math.max((currentProgress - 0.78) / 0.18, 0), 1);

      if (Math.abs(duskFactor - lastDuskFactor) > 0.002) {
        lastDuskFactor = duskFactor;
        skyUniforms.topColor.value.copy(daySkyTop).lerp(duskSkyTop, duskFactor);
        skyUniforms.midColor.value.copy(daySkyMid).lerp(duskSkyMid, duskFactor);
        skyUniforms.botColor.value.copy(daySkyBot).lerp(duskSkyBot, duskFactor);
        if (scene.fog instanceof THREE.FogExp2) scene.fog.color.copy(dayFog).lerp(duskFog, duskFactor);
        lawnMat.color.copy(dayLawnColor).lerp(duskLawnColor, duskFactor);
        sun.color.copy(daySunColor).lerp(duskSunColor, duskFactor);
        sun.intensity = 1.9 - duskFactor * 0.7;
        hemi.intensity = 0.85 - duskFactor * 0.35;
        waterShaderMat.color.copy(dayWaterColor).lerp(duskWaterColor, duskFactor);
        glassMat.emissive.setHex(duskFactor > 0.4 ? 0xf59e0b : 0x0284c7);
        glassMat.emissiveIntensity = 0.14 + duskFactor * 0.48;
        lampHeadMat.emissiveIntensity = 0.4 + duskFactor * 1.6;
      }

      if (autoTourRef.current || !reducedRef.current) {
        // Blinking Telecom Aviation Beacon
        const pulse = (Math.sin(elapsed * 4.5) + 1) * 0.5;
        beaconRedMat.emissiveIntensity = 0.3 + pulse * 2.4;

        // Water Sheen Pulse on Canal & Pool
        waterShaderMat.emissiveIntensity = 0.2 + Math.sin(elapsed * 1.8) * 0.07;

        // LOD: skip limb animation & hide small walker portrait sprites in high-altitude Eagle Sky View
        const skipLimb = angleMode === 'birdseye' || angleMode === 'panorama';
        for (const wb of walkerBadges) {
          wb.visible = angleMode !== 'birdseye';
        }
        craneJibGroup.rotation.y = Math.sin(elapsed * 0.28) * 0.45;
        if (sciAtomGroup) {
          sciAtomGroup.rotation.y = elapsed * 0.65;
        }
        for (const wkr of walkers) {
          let rem = (wkr.offset + elapsed * wkr.speed) % wkr.totalLen;
          let segIdx = 0;
          while (segIdx < wkr.segLengths.length - 1 && rem > wkr.segLengths[segIdx]) {
            rem -= wkr.segLengths[segIdx];
            segIdx++;
          }
          const [ax, az] = wkr.circuit[segIdx];
          const [bx, bz] = wkr.circuit[(segIdx + 1) % wkr.circuit.length];
          const segLen = Math.max(wkr.segLengths[segIdx], 0.001);
          const u = rem / segLen;
          wkr.root.position.set(ax + (bx - ax) * u, 0.2, az + (bz - az) * u);
          wkr.root.rotation.y = Math.atan2(bx - ax, bz - az);
          if (!skipLimb) {
            const swing = Math.sin(elapsed * wkr.speed * 4.8 + wkr.offset) * 0.48;
            wkr.leftLeg.rotation.x = swing;
            wkr.rightLeg.rotation.x = -swing;
            wkr.leftArm.rotation.x = -swing * 0.7;
            wkr.rightArm.rotation.x = swing * 0.7;
          }
        }

        // Live Football Match: Players Dribble, Wind-Up, Kick & Pass the Ball Across the Pitch
        const passCycle = [0, 1, 2, 4, 3, 5, 2, 1];
        const passDur = 1.65;
        const passFloat = elapsed / passDur;
        const passIdx = Math.floor(passFloat) % passCycle.length;
        const passT = passFloat - Math.floor(passFloat);
        const passerIdx = passCycle[passIdx];
        const recvIdx = passCycle[(passIdx + 1) % passCycle.length];

        // Dynamic player positions on local pitch coords so passes move across realistic zones
        const fpLocalPos = footballPlayers.map((fp, idx) => {
          const driftX = Math.sin(elapsed * 0.95 + fp.phase) * 0.65;
          const driftZ = Math.cos(elapsed * 0.85 + fp.phase) * 0.52;
          return {
            x: Math.max(-4.0, Math.min(4.0, fp.baseX + driftX)),
            z: Math.max(-2.05, Math.min(2.05, fp.baseZ + driftZ)),
            idx,
          };
        });

        const passerPos = fpLocalPos[passerIdx];
        const recvPos = fpLocalPos[recvIdx];
        const toRecvX = recvPos.x - passerPos.x;
        const toRecvZ = recvPos.z - passerPos.z;
        const passLen = Math.hypot(toRecvX, toRecvZ) || 1;
        const dirX = toRecvX / passLen;
        const dirZ = toRecvZ / passLen;

        // Kick moment at passT = 0.22: ball stays at passer's kicking foot up to 0.22, then flies to receiver
        const kickOriginX = passerPos.x + dirX * 0.34;
        const kickOriginZ = passerPos.z + dirZ * 0.34;
        const recvTargetX = recvPos.x - dirX * 0.28;
        const recvTargetZ = recvPos.z - dirZ * 0.28;
        const flightU = Math.max(0, Math.min(1, (passT - 0.22) / 0.72));
        const smoothFlight = flightU * flightU * (3 - 2 * flightU);
        const ballLocalX =
          passT < 0.22
            ? passerPos.x + dirX * (0.24 + (passT / 0.22) * 0.12)
            : kickOriginX + (recvTargetX - kickOriginX) * smoothFlight;
        const ballLocalZ =
          passT < 0.22
            ? passerPos.z + dirZ * (0.24 + (passT / 0.22) * 0.12)
            : kickOriginZ + (recvTargetZ - kickOriginZ) * smoothFlight;
        const arcLift = passT >= 0.22 && passT <= 0.94 ? Math.sin(flightU * Math.PI) * 0.58 : 0;
        const footBounce = passT < 0.22 ? Math.abs(Math.sin(passT * Math.PI * 3)) * 0.06 : 0;
        soccerBall.position.set(ballLocalX, 0.42 + arcLift + footBounce, ballLocalZ);
        soccerBall.rotation.x += 0.18;
        soccerBall.rotation.z -= 0.14;

        for (let i = 0; i < footballPlayers.length; i++) {
          const fp = footballPlayers[i];
          const pos = fpLocalPos[i];
          // Nearest challenger slightly closes down the active ball
          const isPasser = i === passerIdx;
          const isReceiver = i === recvIdx;
          let targetX = pos.x;
          let targetZ = pos.z;
          if (!isPasser && !isReceiver && (i === (passerIdx + 3) % 6 || i === (recvIdx + 3) % 6)) {
            targetX = pos.x + (ballLocalX - pos.x) * 0.28;
            targetZ = pos.z + (ballLocalZ - pos.z) * 0.28;
          }
          // Pairwise soft separation so players never clip through one another
          for (let j = 0; j < footballPlayers.length; j++) {
            if (j === i) continue;
            const other = fpLocalPos[j];
            const sx = targetX - other.x;
            const sz = targetZ - other.z;
            const d = Math.hypot(sx, sz);
            if (d > 0.001 && d < 0.72) {
              targetX += (sx / d) * (0.72 - d) * 0.6;
              targetZ += (sz / d) * (0.72 - d) * 0.6;
            }
          }
          fp.rig.root.position.set(64 + targetX, 0.25, 12 + targetZ);
          // Face the pass target when kicking, otherwise face the ball!
          const lookDx = isPasser ? toRecvX : ballLocalX - targetX;
          const lookDz = isPasser ? toRecvZ : ballLocalZ - targetZ;
          fp.rig.root.rotation.y = Math.atan2(lookDx, lookDz);

          if (!skipLimb) {
            if (isPasser && passT < 0.36) {
              // Dedicated wind-up -> crisp forward kick strike
              const kickAngle =
                passT < 0.14
                  ? -0.75 * (passT / 0.14)
                  : -0.75 + 1.65 * Math.min(1, (passT - 0.14) / 0.14);
              fp.rig.rightLeg.rotation.x = -kickAngle;
              fp.rig.leftLeg.rotation.x = 0.22;
              fp.rig.leftArm.rotation.x = -0.45;
              fp.rig.rightArm.rotation.x = 0.45;
            } else {
              const sw = Math.sin(elapsed * 6.8 + fp.phase) * 0.56;
              fp.rig.leftLeg.rotation.x = sw;
              fp.rig.rightLeg.rotation.x = -sw;
              fp.rig.leftArm.rotation.x = -sw * 0.75;
              fp.rig.rightArm.rotation.x = sw * 0.75;
            }
          }
        }

        // Track Runners orbiting the red elliptical track lane
        for (const tr of trackRunners) {
          const ang = tr.phase + elapsed * tr.speed;
          const rx = 9.4;
          const rz = 5.4;
          const px = 64 + Math.cos(ang) * rx;
          const pz = 12 + Math.sin(ang) * rz;
          const tx = -Math.sin(ang) * rx;
          const tz = Math.cos(ang) * rz;
          tr.rig.root.position.set(px, 0.22, pz);
          tr.rig.root.rotation.y = Math.atan2(tx, tz);
          if (!skipLimb) {
            const sw = Math.sin(elapsed * 8.0 + tr.phase) * 0.65;
            tr.rig.leftLeg.rotation.x = sw;
            tr.rig.rightLeg.rotation.x = -sw;
            tr.rig.leftArm.rotation.x = -sw * 0.8;
            tr.rig.rightArm.rotation.x = sw * 0.8;
          }
        }

        // Basketball Match: Active Dribbling, Passing & Parabolic Hoop Shots
        const bbDur = 2.4;
        const bbFloat = elapsed / bbDur;
        const bbPlay = Math.floor(bbFloat) % 4; // 0->1 dribble/pass West, 1->East hoop shot, 2->3 pass East, 3->West hoop shot
        const bbT = bbFloat - Math.floor(bbFloat);
        const bbLocalPos = basketballPlayers.map((bp) => ({
          x: bp.baseX + Math.sin(elapsed * 1.1 + bp.phase) * 0.65,
          z: bp.baseZ + Math.cos(elapsed * 1.0 + bp.phase) * 0.55,
        }));

        const handlerIdx = bbPlay;
        const handlerPos = bbLocalPos[handlerIdx];
        const hoopTargetX = handlerIdx < 2 ? 3.29 : -3.29;
        let bbBallX = handlerPos.x;
        let bbBallY = 0.55;
        let bbBallZ = handlerPos.z;

        if (bbT < 0.45) {
          // Player dribbles toward shooting arc
          const drib = Math.abs(Math.sin(elapsed * 7.5));
          bbBallX = handlerPos.x + (hoopTargetX > 0 ? 0.32 : -0.32);
          bbBallZ = handlerPos.z + 0.16;
          bbBallY = 0.48 + drib * 0.48;
        } else if (bbT < 0.85) {
          // High-arc jump shot toward rim (x = +-3.29, y = 1.72, z = 0)
          const shotU = (bbT - 0.45) / 0.4;
          bbBallX = handlerPos.x + (hoopTargetX - handlerPos.x) * shotU;
          bbBallZ = handlerPos.z * (1 - shotU);
          bbBallY = 1.15 * (1 - shotU) + 1.82 * shotU + Math.sin(shotU * Math.PI) * 1.35;
        } else {
          // Crisp swish drop through the rim and rebound bounce
          const rebU = (bbT - 0.85) / 0.15;
          const nextHandler = bbLocalPos[(handlerIdx + 1) % 4];
          bbBallX = hoopTargetX + (nextHandler.x - hoopTargetX) * rebU * 0.65;
          bbBallZ = nextHandler.z * rebU * 0.65;
          bbBallY = 1.65 * (1 - rebU) + 0.48 * rebU;
        }
        basketballMesh.position.set(bbBallX, bbBallY, bbBallZ);

        for (let i = 0; i < basketballPlayers.length; i++) {
          const bp = basketballPlayers[i];
          const p = bbLocalPos[i];
          bp.rig.root.position.set(10.8 + p.x, 0.33, -4.5 + p.z);
          const aimX = i === handlerIdx && bbT >= 0.4 ? hoopTargetX - p.x : bbBallX - p.x;
          const aimZ = i === handlerIdx && bbT >= 0.4 ? -p.z : bbBallZ - p.z;
          bp.rig.root.rotation.y = Math.atan2(aimX, aimZ);
          if (!skipLimb) {
            const isShooting = i === handlerIdx && bbT >= 0.42 && bbT <= 0.65;
            const sw = Math.sin(elapsed * 5.8 + bp.phase) * 0.48;
            bp.rig.leftLeg.rotation.x = sw;
            bp.rig.rightLeg.rotation.x = -sw;
            bp.rig.leftArm.rotation.x = isShooting ? -2.35 : -0.45 + sw * 0.4;
            bp.rig.rightArm.rotation.x = isShooting ? -2.45 : -0.45 - sw * 0.4;
          }
        }

        // Continuous unobstructed vehicle movement along outer Ring Boulevards
        movingShuttle1.position.x = ((elapsed * 5.8 + 135) % 270) - 135;
        // White campus shuttle cleanly loops around all 4 sides of the Campus Ring Boulevard (x = +-46, z = -57..+47)
        const carPerimeterLen = 2 * 92 + 2 * 104;
        const carDist = (elapsed * 6.5) % carPerimeterLen;
        if (carDist < 104) {
          movingCar.position.set(46, 0.16, 47 - carDist);
          movingCar.rotation.y = Math.PI / 2;
        } else if (carDist < 104 + 92) {
          movingCar.position.set(46 - (carDist - 104), 0.16, -57);
          movingCar.rotation.y = Math.PI;
        } else if (carDist < 2 * 104 + 92) {
          movingCar.position.set(-46, 0.16, -57 + (carDist - 196));
          movingCar.rotation.y = -Math.PI / 2;
        } else {
          movingCar.position.set(-46 + (carDist - 300), 0.16, 47);
          movingCar.rotation.y = 0;
        }
      }

      renderer.render(scene, camera);

      // Project crisp 3D landmark waypoints for interactive HUD pins (throttled ~8Hz to avoid React re-render storm)
      const nowMs = performance.now();
      if (onProjectWaypointsRef.current && nowMs - lastProjMs >= 130) {
        lastProjMs = nowMs;
        const vw = renderer.domElement.clientWidth || window.innerWidth;
        const vh = renderer.domElement.clientHeight || window.innerHeight;
        let projKey = '';
        const projected: ProjectedWaypoint[] = waypointConfigs.map((wp) => {
          projVec.copy(wp.anchor).project(camera);
          const inFront = projVec.z >= -1 && projVec.z <= 1;
          const sx = Math.round((projVec.x * 0.5 + 0.5) * vw);
          const sy = Math.round((-projVec.y * 0.5 + 0.5) * vh);
          const visible = inFront && sx > 64 && sx < vw - 64 && sy > 94 && sy < vh - 96;
          projKey += `${visible ? 1 : 0}:${Math.round(sx / 8)}:${Math.round(sy / 8)}|`;
          return {
            id: wp.id,
            label: wp.label,
            subtitle: wp.subtitle,
            x: sx,
            y: sy,
            visible,
            accentColor: wp.accentColor,
          };
        });
        if (projKey !== lastProjKey) {
          lastProjKey = projKey;
          onProjectWaypointsRef.current(projected);
        }
      }
      if (!signaledReady) {
        signaledReady = true;
        renderer.domElement.style.opacity = '1';
        onReadyRef.current?.();
      }

      if (!disposed && !paused) {
        const renderMs = performance.now() - frameStart;
        if (renderMs > 18) {
          rafId = 0;
          paceTimerId = window.setTimeout(() => {
            paceTimerId = 0;
            if (!disposed && !paused) rafId = window.requestAnimationFrame(animate);
          }, 16);
        } else {
          rafId = window.requestAnimationFrame(animate);
        }
      }
    };

    const syncPlayback = () => {
      if (disposed) return;
      const shouldRun = !document.hidden && isActiveRef.current;
      if (!shouldRun) {
        paused = true;
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        if (paceTimerId) {
          window.clearTimeout(paceTimerId);
          paceTimerId = 0;
        }
      } else if (paused || (!rafId && !paceTimerId)) {
        paused = false;
        clock.getDelta();
        animate();
      }
    };

    syncPlaybackRef.current = syncPlayback;

    updateTargetScroll();
    window.addEventListener('scroll', updateTargetScroll, { passive: true });
    window.addEventListener('resize', handleResize);
    document.addEventListener('visibilitychange', syncPlayback);
    syncPlayback();

    return () => {
      disposed = true;
      window.clearTimeout(neighborhoodTimerId);
      syncPlaybackRef.current = null;
      ro?.disconnect();
      window.cancelAnimationFrame(rafId);
      if (paceTimerId) window.clearTimeout(paceTimerId);
      window.removeEventListener('scroll', updateTargetScroll);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      dom.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      dom.removeEventListener('touchstart', handleTouchStart);
      dom.removeEventListener('touchmove', handleTouchMove);
      dom.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('wheel', handleWheel);
      window.visualViewport?.removeEventListener('resize', refreshMaxScroll);
      document.removeEventListener('visibilitychange', syncPlayback);
      for (const d of disposables) d.dispose();
      renderer.dispose();
      if (dom.parentNode === container) {
        container.removeChild(dom);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-auto touch-pan-y"
      style={{
        background:
          'linear-gradient(180deg, #0D2758 0%, #1F4E96 14%, #5293D6 45%, #C6E4FA 70%, #86BE80 100%)',
      }}
    />
  );
}
