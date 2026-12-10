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

export interface SchoolBackdrop3DProps {
  cameraAngle?: CameraAngleId;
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

function createProceduralEnvTexture(): THREE.DataTexture {
  const width = 64;
  const height = 32;
  const data = new Uint8Array(width * height * 4);
  const top = new THREE.Color('#4a8fe0');
  const mid = new THREE.Color('#dceeff');
  const gnd = new THREE.Color('#7ca875');
  const tmp = new THREE.Color();

  for (let y = 0; y < height; y++) {
    const v = y / (height - 1);
    if (v > 0.5) {
      tmp.copy(mid).lerp(top, (v - 0.5) * 2);
    } else {
      tmp.copy(gnd).lerp(mid, v * 2);
    }
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      data[idx] = Math.round(tmp.r * 255);
      data[idx + 1] = Math.round(tmp.g * 255);
      data[idx + 2] = Math.round(tmp.b * 255);
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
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

function createSignTexture(title: string, subtitle: string, bg: string, fg = '#FFFFFF', accent = '#F5C518'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 112;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 112);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, 512, 7);
    ctx.fillStyle = fg;
    ctx.font = '800 30px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 256, 44);
    ctx.font = '700 18px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = '#F5C518';
    ctx.fillText(subtitle, 256, 82);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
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
  const resetOrbitRef = useRef<(() => void) | null>(null);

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
  }, [onSelectComplex, onSelectGrade, onSelectFacility, onSelectPlot, onProjectWaypoints, onUserInteract, onHoverTarget, onScrollProgress, onReady]);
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
      onWebGLError?.();
      return;
    }

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.1));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Sky Dome Gradient
    const daySkyTop = new THREE.Color('#4085db');
    const daySkyMid = new THREE.Color('#cbe4fb');
    const daySkyBot = new THREE.Color('#fff5e0');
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
    scene.fog = new THREE.FogExp2(dayFog.getHex(), 0.0034);

    const camera = new THREE.PerspectiveCamera(width < 768 ? 48 : 42, width / height, 0.4, 900);
    camera.position.set(-14, 24, 54);

    // Lighting — Crisp Architectural Sun & Sky Fill
    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x5c7c48, 0.85);
    scene.add(hemi);

    const daySunColor = new THREE.Color('#fff5e0');
    const duskSunColor = new THREE.Color('#ffb36b');
    const sun = new THREE.DirectionalLight(daySunColor.getHex(), 2.45);
    sun.position.set(52, 54, 40);
    sun.castShadow = true;
    sun.shadow.mapSize.set(512, 512);
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 240;
    sun.shadow.camera.left = -72;
    sun.shadow.camera.right = 72;
    sun.shadow.camera.top = 72;
    sun.shadow.camera.bottom = -72;
    sun.shadow.bias = -0.0005;
    scene.add(sun);

    const fill = new THREE.DirectionalLight(0xcbe8ff, 0.5);
    fill.position.set(-50, 28, -40);
    scene.add(fill);

    // PBR Materials + Procedural Architectural Textures + Contact AO
    const stoneMat = track(new THREE.MeshStandardMaterial({ color: '#f6f2ea', roughness: 0.72, envMapIntensity: 0.3 }));
    const warmStoneMat = track(new THREE.MeshStandardMaterial({ color: '#e6dfd3', roughness: 0.82 }));
    const brickTex = track(createBrickTexture('#ba4937', '#e6ddd2'));
    const plasterTex = track(createTerracottaPlasterTexture());
    const timberTex = track(createTimberSlatTexture());
    const aoTex = track(createContactAOTexture());
    const brickMat = track(new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.8 }));
    const slateRoofMat = track(new THREE.MeshStandardMaterial({ color: '#243247', roughness: 0.56, metalness: 0.14 }));
    const timberMat = track(new THREE.MeshStandardMaterial({ map: timberTex, roughness: 0.7 }));
    const darkSteelMat = track(new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.35, metalness: 0.55, envMapIntensity: 0.9 }));
    const brushedMetalMat = track(new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.28, metalness: 0.75, envMapIntensity: 1.0 }));
    const goldMat = track(new THREE.MeshStandardMaterial({ color: '#f5c518', roughness: 0.28, metalness: 0.35 }));
    const plazaMat = track(new THREE.MeshStandardMaterial({ color: '#e4ddd1', roughness: 0.88 }));
    const roadMat = track(new THREE.MeshStandardMaterial({ color: '#3b4758', roughness: 0.9 }));

    // Custom GLSL Fresnel & Ripple Water Shader (Central Pond + Perimeter Creek)
    const waterUniforms = {
      uTime: { value: 0 },
      uDusk: { value: 0 },
    };
    const waterShaderMat = track(
      new THREE.ShaderMaterial({
        uniforms: waterUniforms,
        vertexShader: `
          varying vec2 vUv;
          varying vec3 vWorldPos;
          void main() {
            vUv = uv;
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform float uDusk;
          varying vec2 vUv;
          varying vec3 vWorldPos;
          void main() {
            float wave1 = sin(vWorldPos.x * 2.1 + uTime * 2.2) * cos(vWorldPos.z * 1.9 - uTime * 1.6);
            float wave2 = sin((vWorldPos.x + vWorldPos.z) * 3.4 - uTime * 2.8) * 0.5;
            float caustic = smoothstep(0.35, 0.95, wave1 + wave2);
            vec3 dayDeep = vec3(0.08, 0.45, 0.68);
            vec3 daySky = vec3(0.56, 0.85, 0.98);
            vec3 duskDeep = vec3(0.06, 0.16, 0.34);
            vec3 duskSky = vec3(0.95, 0.62, 0.22);
            vec3 base = mix(dayDeep, duskDeep, uDusk);
            vec3 sheen = mix(daySky, duskSky, uDusk);
            float fresnel = clamp(0.28 + 0.42 * length(vUv - 0.5) * 2.0, 0.0, 1.0);
            vec3 col = mix(base, sheen, fresnel * 0.68) + vec3(0.22, 0.32, 0.38) * caustic * 0.35;
            gl_FragColor = vec4(col, 1.0);
          }
        `,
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
    const greenRoofMat = track(new THREE.MeshStandardMaterial({ color: '#4d9e59', roughness: 0.85 }));
    const neonCyanMat = track(new THREE.MeshStandardMaterial({ color: '#22d3ee', emissive: '#06b6d4', emissiveIntensity: 1.35, roughness: 0.2 }));
    const beaconRedMat = track(new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ef4444', emissiveIntensity: 2.0, roughness: 0.2 }));
    const dayLawnColor = new THREE.Color('#8bc285');
    const duskLawnColor = new THREE.Color('#163325');
    const lawnMat = track(new THREE.MeshStandardMaterial({ color: dayLawnColor.clone(), roughness: 0.95 }));
    const padMat = track(new THREE.MeshStandardMaterial({ color: '#73ad6d', roughness: 0.92 }));

    const glassTex = track(createWindowTexture('#1e293b', '#7dd3fc', '#e0f2fe'));
    const glassMat = track(
      new THREE.MeshStandardMaterial({
        map: glassTex,
        roughness: 0.14,
        metalness: 0.28,
        envMapIntensity: 1.1,
        emissive: new THREE.Color('#0284c7'),
        emissiveIntensity: 0.14,
      }),
    );
    const tintedGlassMat = track(
      new THREE.MeshStandardMaterial({
        color: '#38bdf8',
        transparent: true,
        opacity: 0.56,
        roughness: 0.08,
        metalness: 0.25,
        envMapIntensity: 1.2,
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
      m.castShadow = options?.cast ?? true;
      m.receiveShadow = options?.receive ?? true;
      if (options?.complexId) m.userData.complexId = options.complexId;
      if (options?.gradeId) m.userData.gradeId = options.gradeId;
      if (options?.facilityId) m.userData.facilityId = options.facilityId;
      if (options?.plotId) m.userData.plotId = options.plotId;
      parent.add(m);
      return m;
    };

    // 1. VAST SCALABLE MASTER-PLANNED TERRAIN (1600 x 1600)
    const groundGeo = track(new THREE.PlaneGeometry(1600, 1600, 56, 56));
    groundGeo.rotateX(-Math.PI / 2);
    const posAttr = groundGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const z = posAttr.getZ(i);
      const dist = Math.hypot(x, z + 6);
      if (dist > 66) {
        const t = Math.min(1, (dist - 66) / 180);
        const undulation = (Math.sin(x * 0.025) * Math.cos(z * 0.022) + 1) * 6.5;
        const roadClear = Math.abs(x) < 20 && z > 20 ? 0.12 : 1;
        posAttr.setY(i, t * undulation * roadClear);
      }
    }
    groundGeo.computeVertexNormals();
    const groundMesh = new THREE.Mesh(groundGeo, lawnMat);
    groundMesh.receiveShadow = true;
    scene.add(groundMesh);

    const campusPad = makeMesh(scene, new THREE.CylinderGeometry(64, 67, 0.18, 56), padMat, { cast: false });
    campusPad.position.set(0, 0.05, -4);

    // 2. MASTER-PLANNED VEHICULAR ROAD NETWORK, PARKING BAY & ELECTRICAL MICROGRID
    // Central Gate Feeder Road + North-South Perimeter Ring Boulevard (x = -34, x = +34)
    makeMesh(scene, new THREE.BoxGeometry(7.6, 0.08, 156), roadMat, { cast: false }).position.set(0, 0.12, 114);
    makeMesh(scene, new THREE.BoxGeometry(126, 0.08, 6.4), roadMat, { cast: false }).position.set(0, 0.12, 37);
    makeMesh(scene, new THREE.BoxGeometry(116, 0.08, 5.8), roadMat, { cast: false }).position.set(0, 0.12, -48);
    makeMesh(scene, new THREE.BoxGeometry(6.0, 0.08, 91), roadMat, { cast: false }).position.set(-34, 0.12, -5.5);
    makeMesh(scene, new THREE.BoxGeometry(6.0, 0.08, 91), roadMat, { cast: false }).position.set(34, 0.12, -5.5);
    // Gate Entry Rotary & Landscaped Roundabout Island
    makeMesh(scene, new THREE.CylinderGeometry(7.2, 7.2, 0.1, 36), roadMat, { cast: false }).position.set(0, 0.13, 41);
    makeMesh(scene, new THREE.CylinderGeometry(3.4, 3.8, 0.4, 28), greenRoofMat).position.set(0, 0.28, 41);

    // Concrete Street Curbs along Front Boulevard
    makeMesh(scene, new THREE.BoxGeometry(68, 0.22, 0.35), warmStoneMat, { cast: false }).position.set(0, 0.2, 33.6);
    makeMesh(scene, new THREE.BoxGeometry(30, 0.22, 0.35), warmStoneMat, { cast: false }).position.set(-20, 0.2, 40.3);
    makeMesh(scene, new THREE.BoxGeometry(30, 0.22, 0.35), warmStoneMat, { cast: false }).position.set(20, 0.2, 40.3);

    // Visitor & Parent Drop-Off Parking Plaza (Front East Bay: x = 10..26, z = 31.5)
    makeMesh(scene, new THREE.BoxGeometry(16, 0.09, 5.6), roadMat, { cast: false }).position.set(18, 0.13, 31.2);
    for (let px = 11.5; px <= 24.5; px += 2.6) {
      makeMesh(scene, new THREE.BoxGeometry(0.12, 0.02, 3.8), track(new THREE.MeshBasicMaterial({ color: '#ffffff' })), { cast: false }).position.set(px, 0.19, 31.2);
    }

    // West Innovation Homes Cul-de-Sac Road
    makeMesh(scene, new THREE.BoxGeometry(36, 0.08, 4.2), roadMat, { cast: false }).position.set(-32, 0.12, 29.5);
    makeMesh(scene, new THREE.CylinderGeometry(5.2, 5.2, 0.09, 24), roadMat, { cast: false }).position.set(-48, 0.12, 29.5);

    // Dashed Lane Markings + Zebra Crosswalks (Instanced)
    const dashGeo = track(new THREE.BoxGeometry(0.24, 0.02, 2.2));
    const dashMat = track(new THREE.MeshBasicMaterial({ color: '#f8fafc' }));
    const dashInst = new THREE.InstancedMesh(dashGeo, dashMat, 64);
    const dummy = new THREE.Object3D();
    let dIdx = 0;
    for (let i = 0; i < 24; i++) {
      dummy.position.set(0, 0.17, 50 + i * 5);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      dashInst.setMatrixAt(dIdx++, dummy.matrix);
    }
    for (let i = 0; i < 22; i++) {
      dummy.position.set(-54 + i * 5, 0.17, 37);
      dummy.rotation.set(0, Math.PI / 2, 0);
      dummy.updateMatrix();
      dashInst.setMatrixAt(dIdx++, dummy.matrix);
    }
    for (let i = 0; i < 16; i++) {
      dummy.position.set(-3.0 + (i % 8) * 0.85, 0.17, i < 8 ? 34.4 : 39.6);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1.6, 1, 0.7);
      dummy.updateMatrix();
      dashInst.setMatrixAt(dIdx++, dummy.matrix);
    }
    dashInst.count = dIdx;
    scene.add(dashInst);

    // Electrical Utility Substation, Solar Microgrid & Perimeter Power Line (East Utility Zone x = 40, z = -34)
    const utilityGroup = new THREE.Group();
    utilityGroup.position.set(41, 0, -34);
    makeMesh(utilityGroup, new THREE.BoxGeometry(9.6, 0.3, 8.2), warmStoneMat).position.y = 0.15;
    for (const tx of [-2.4, 0, 2.4]) {
      makeMesh(utilityGroup, new THREE.BoxGeometry(1.5, 1.8, 1.4), darkSteelMat).position.set(tx, 1.2, -1.6);
      makeMesh(utilityGroup, new THREE.CylinderGeometry(0.18, 0.18, 0.5, 8), brushedMetalMat).position.set(tx, 2.35, -1.6);
    }
    const solarPanelMat = track(new THREE.MeshStandardMaterial({ color: '#1e3a8a', roughness: 0.2, metalness: 0.65 }));
    for (const sx of [-2.6, 0.4, 3.4]) {
      const bank = makeMesh(utilityGroup, new THREE.BoxGeometry(2.4, 0.1, 3.2), solarPanelMat);
      bank.rotation.x = 0.35;
      bank.position.set(sx - 0.4, 1.2, 2.0);
    }
    scene.add(utilityGroup);

    // Clean Perimeter Power Pylons along East Collector Corridor (Instanced)
    const pylonPoleGeo = track(new THREE.CylinderGeometry(0.12, 0.18, 8.5, 8));
    const pylonCrossGeo = track(new THREE.BoxGeometry(2.8, 0.14, 0.14));
    const pylonPoles = new THREE.InstancedMesh(pylonPoleGeo, brushedMetalMat, 6);
    const pylonCross = new THREE.InstancedMesh(pylonCrossGeo, darkSteelMat, 6);
    for (let p = 0; p < 6; p++) {
      const pz = -36 + p * 14;
      dummy.position.set(39, 4.25, pz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      pylonPoles.setMatrixAt(p, dummy.matrix);
      dummy.position.set(39, 7.9, pz);
      dummy.updateMatrix();
      pylonCross.setMatrixAt(p, dummy.matrix);
    }
    scene.add(pylonPoles, pylonCross);

    // Split Limestone Promenade & Cross-Avenues
    makeMesh(scene, new THREE.BoxGeometry(6.4, 0.12, 41), plazaMat, { cast: false }).position.set(0, 0.16, 14.5);
    makeMesh(scene, new THREE.BoxGeometry(6.4, 0.12, 15), plazaMat, { cast: false }).position.set(0, 0.16, -29.5);
    for (const cz of [24, 16, 4, -22, -36]) {
      makeMesh(scene, new THREE.BoxGeometry(62, 0.12, 3.4), plazaMat, { cast: false }).position.set(0, 0.16, cz);
    }

    // Central Amphitheatre Quad Plaza
    makeMesh(scene, new THREE.CylinderGeometry(7.8, 8.2, 0.22, 36), plazaMat, { cast: false }).position.set(0, 0.18, 4);
    makeMesh(scene, new THREE.CylinderGeometry(4.4, 4.4, 0.28, 32), greenRoofMat, { cast: false }).position.set(0, 0.22, 4);

    // Reflecting Pond with Custom Fresnel Shader & Timber Bridge + North-West Scenic River Canal
    const pond = makeMesh(scene, new THREE.CylinderGeometry(6.1, 6.1, 0.14, 36), waterShaderMat, { cast: false });
    pond.scale.set(1.45, 1, 0.72);
    pond.position.set(0, 0.2, -14);
    const pondRim = makeMesh(scene, new THREE.TorusGeometry(6.15, 0.26, 8, 36), warmStoneMat, { cast: false });
    pondRim.rotation.x = Math.PI / 2;
    pondRim.scale.set(1.45, 0.72, 1);
    pondRim.position.set(0, 0.24, -14);

    // Master-Planned Scenic Riverfront Canal bordering North Campus Edge
    const riverSeg1 = makeMesh(scene, new THREE.BoxGeometry(118, 0.12, 9.5), waterShaderMat, { cast: false });
    riverSeg1.position.set(-14, 0.16, -60);
    riverSeg1.rotation.y = 0.08;
    const riverBankS = makeMesh(scene, new THREE.BoxGeometry(120, 0.22, 1.1), warmStoneMat, { cast: false });
    riverBankS.position.set(-14, 0.16, -54.8);
    riverBankS.rotation.y = 0.08;

    const rippleRing = makeMesh(
      scene,
      new THREE.RingGeometry(1.4, 1.65, 32),
      track(new THREE.MeshBasicMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.45, side: THREE.DoubleSide })),
      { cast: false, receive: false },
    );
    rippleRing.rotation.x = -Math.PI / 2;
    rippleRing.position.set(3.2, 0.29, -14);

    makeMesh(scene, new THREE.BoxGeometry(2.8, 0.22, 9.8), timberMat).position.set(0, 0.46, -14);
    for (const rx of [-1.25, 1.25]) {
      makeMesh(scene, new THREE.BoxGeometry(0.14, 0.55, 9.6), darkSteelMat).position.set(rx, 0.76, -14);
    }

    // Tracked clickable meshes + Cutaway Roof Registry
    const clickableMeshes: THREE.Object3D[] = [];
    const roofCutawayMap = new Map<string, { roofGroup: THREE.Group; isPrivate?: boolean }>();

    // 3. GRAND ENTRANCE PORTAL & MONUMENT (Positioned cleanly on South Boulevard entry z = 34)
    const gate = new THREE.Group();
    gate.position.set(0, 0, 34);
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
      createSignTexture('EDVOURA LEARNING HUB', 'GRADES 1–12 · ADULT & EXAM PREP', '#0A1628', '#FFFFFF', '#F5C518'),
    );
    const gateBanner = new THREE.Mesh(
      track(new THREE.PlaneGeometry(6.4, 0.78)),
      track(new THREE.MeshBasicMaterial({ map: gateBannerTex })),
    );
    gateBanner.position.set(0, 4.25, 0.65);
    gateBanner.userData.facilityId = 'main-gate';
    gate.add(gateBanner);
    scene.add(gate);

    // Helper: add classroom interior (desks + board) for Dollhouse Cutaway
    const addClassroomInterior = (parent: THREE.Group, accentColor: string) => {
      const interior = new THREE.Group();
      const boardMat = track(new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.6 }));
      const deskMat = track(new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.7 }));
      makeMesh(interior, new THREE.BoxGeometry(3.2, 1.1, 0.12), boardMat, { cast: false }).position.set(0, 1.35, -1.6);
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
    const skyBlueRoofMat = track(new THREE.MeshStandardMaterial({ color: '#2B8AE2', roughness: 0.42, metalness: 0.16 }));
    const terracottaMat = track(new THREE.MeshStandardMaterial({ map: plasterTex, roughness: 0.76 }));
    const brickRedMat = track(new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.8 }));
    const amberTimberMat = track(new THREE.MeshStandardMaterial({ map: timberTex, roughness: 0.68 }));
    const warmWhiteMat = track(new THREE.MeshStandardMaterial({ color: '#FBF9F5', roughness: 0.62 }));
    const busBodyMat = track(new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.3, metalness: 0.22 }));
    const tireMat = track(new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.85 }));

    const attachComplexSign = (parent: THREE.Group, cid: string, title: string, subtitle: string, accent: string, x: number, y: number, z: number, w = 4.0) => {
      const plaqueH = 0.68;
      // Thin bronze/navy architectural backing bezel
      makeMesh(parent, new THREE.BoxGeometry(w + 0.12, plaqueH + 0.1, 0.08), darkSteelMat, { cast: false }).position.set(x, y, z - 0.05);
      const sTex = track(createSignTexture(title, subtitle, '#0A1628', '#FFFFFF', accent));
      const sign = new THREE.Mesh(
        track(new THREE.PlaneGeometry(w, plaqueH)),
        track(new THREE.MeshBasicMaterial({ map: sTex })),
      );
      sign.position.set(x, y, z);
      sign.userData.complexId = cid;
      parent.add(sign);
      clickableMeshes.push(sign);
    };

    // Soft Baked Contact-AO Grounding Under Main Complexes
    addContactAO(scene, 7, 0.17, 12, 22, 20);
    addContactAO(scene, -14, 0.17, -12, 21, 17);
    addContactAO(scene, 24, 0.17, -8, 21, 16);
    addContactAO(scene, 25, 0.17, 12, 16, 12);
    addContactAO(scene, 24, 0.17, -24, 15, 12);
    addContactAO(scene, -16, 0.17, 23, 15, 11);
    addContactAO(scene, -24, 0.17, -2, 15, 12);
    addContactAO(scene, -22, 0.17, 12, 13, 10);
    addContactAO(scene, -12, 0.17, -32, 14, 14);
    addContactAO(scene, 12, 0.17, -32, 13, 10);

    // A. ELEMENTARY SCHOOL COMPLEX (Grades 1–6) — Iconic L-Shaped Terracotta & Sky-Blue Roof Campus Centerpiece (7, 12)
    {
      const cid = 'elementary-complex';
      const el = new THREE.Group();
      el.position.set(7, 0, 12);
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
        const jMat = track(new THREE.MeshStandardMaterial({ color: jc, roughness: 0.45 }));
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
      attachComplexSign(el, cid, 'ELEMENTARY SCHOOL', 'GRADES 1–6 · EMERALD–TOPAZ', '#15803D', -1.0, 3.85, 0.2, 4.6);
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
      attachComplexSign(jnr, cid, 'JUNIOR HIGH (G7–9)', 'OPAL · TURQUOISE · ONYX', '#0E7490', 0, 4.1, -1.25, 4.6);
      scene.add(jnr);
    }

    // C. SENIOR HIGH ACADEMY (Grades 10–12) — Symmetrical 3-Wing Brick & White Stone Portico Hall (24, -8)
    {
      const cid = 'senior-complex';
      const snr = new THREE.Group();
      snr.position.set(24, 0, -8);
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
      attachComplexSign(snr, cid, 'SENIOR HIGH ACADEMY', 'GRADES 10–12 · HONOURS', '#9F1239', 0, 2.45, 4.42, 4.4);
      scene.add(snr);
    }

    // D. IGCSE, TOEFL & CAMBRIDGE PREP HALL (25, 12)
    {
      const cid = 'igcse-prep';
      const ig = new THREE.Group();
      ig.position.set(25, 0, 12);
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
      attachComplexSign(ig, cid, 'IGCSE · TOEFL · CAMBRIDGE', 'INTERNATIONAL EXAMS HALL', '#1D4ED8', 0, 3.9, 3.55, 4.6);
      scene.add(ig);
    }

    // E. WAEC, NECO, GCE & JAMB PREP CENTRE (24, -24)
    {
      const cid = 'waec-prep';
      const waec = new THREE.Group();
      waec.position.set(24, 0, -24);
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
      attachComplexSign(waec, cid, 'WAEC · NECO · JAMB', 'CBT & EXAM MASTERY HALL', '#B45309', 0, 3.55, 3.45, 4.4);
      scene.add(waec);
    }

    // F. STAFF QUARTERS & FACULTY HALL (-24, -2)
    {
      const cid = 'staff-quarters';
      const stf = new THREE.Group();
      stf.position.set(-24, 0, -2);
      makeMesh(stf, new THREE.BoxGeometry(11.2, 0.3, 8.2), warmStoneMat, { cast: false }).position.y = 0.15;
      const body = makeMesh(stf, new THREE.BoxGeometry(9.8, 3.4, 6.0), warmWhiteMat, { complexId: cid });
      body.position.y = 1.9;
      clickableMeshes.push(body);
      makeMesh(stf, new THREE.BoxGeometry(8.4, 2.2, 6.15), glassMat, { complexId: cid }).position.y = 1.9;
      for (const tx of [-3.2, 0, 3.2]) {
        makeMesh(stf, new THREE.BoxGeometry(0.28, 3.4, 0.28), amberTimberMat).position.set(tx, 1.9, 3.12);
      }
      const sRoof = new THREE.Group();
      makeMesh(sRoof, new THREE.BoxGeometry(10.6, 0.24, 6.8), track(new THREE.MeshStandardMaterial({ color: '#7E22CE', roughness: 0.6 }))).position.y = 3.72;
      addRoofPitched(sRoof, 10.4, 1.25, 6.6, 3.84, terracottaMat);
      stf.add(sRoof);
      roofCutawayMap.set(cid, { roofGroup: sRoof });
      attachComplexSign(stf, cid, 'STAFF QUARTERS', 'LEAD EDUCATOR: AKINOLA OLUJOBI', '#7E22CE', 0, 3.35, 3.22, 4.8);
      scene.add(stf);
    }

    // G. ADULT & CONTINUING EDUCATION CENTRE (-16, 23)
    {
      const cid = 'adult-education';
      const ad = new THREE.Group();
      ad.position.set(-16, 0, 23);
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
      attachComplexSign(ad, cid, 'ADULT EDUCATION', 'CAREER · LANGUAGES · EXAMS', '#0F766E', 0, 3.55, 3.05, 4.4);
      scene.add(ad);
    }

    // H. ADMINISTRATION & CLOCK TOWER (-22, 12)
    {
      const cid = 'admin-hall';
      const admin = new THREE.Group();
      admin.position.set(-22, 0, 12);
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
      attachComplexSign(admin, cid, 'ADMIN & CLOCK TOWER', 'ADMISSIONS & PORTAL', '#F5C518', 0, 3.25, 2.65, 4.2);
      scene.add(admin);
    }

    // I. GRAND CANTILEVERED ROTUNDA LIBRARY (-12, -32)
    {
      const cid = 'library-centre';
      const lib = new THREE.Group();
      lib.position.set(-12, 0, -32);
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
      attachComplexSign(lib, cid, 'GRAND LIBRARY', 'BOOKS & CURRICULUM', '#4F46E5', 0, 2.6, 4.65, 4.0);
      scene.add(lib);
    }

    // J. SCIENCE & 3D STEM OBSERVATORY LAB (12, -32)
    {
      const cid = 'science-lab';
      const sci = new THREE.Group();
      sci.position.set(12, 0, -32);
      makeMesh(sci, new THREE.BoxGeometry(8.8, 0.36, 6.6), warmStoneMat).position.y = 0.18;
      const sciBody = makeMesh(sci, new THREE.BoxGeometry(7.8, 3.4, 5.4), warmWhiteMat, { complexId: cid });
      sciBody.position.y = 2.0;
      clickableMeshes.push(sciBody);
      makeMesh(sci, new THREE.BoxGeometry(6.8, 2.1, 5.55), glassMat, { complexId: cid }).position.y = 2.0;
      const sciRoof = new THREE.Group();
      makeMesh(sciRoof, new THREE.SphereGeometry(2.3, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), tintedGlassMat).position.y = 3.7;
      sci.add(sciRoof);
      roofCutawayMap.set(cid, { roofGroup: sciRoof });
      attachComplexSign(sci, cid, 'SCIENCE & 3D STEM', 'ANATOMY & MATH STUDIO', '#0284C7', 0, 2.75, 2.9, 4.2);
      scene.add(sci);
    }

    // K. YELLOW SCHOOL SHUTTLES & CAMPUS VEHICLES (Drop-Off Plaza + Active Roadway)
    const headlightMat = track(new THREE.MeshBasicMaterial({ color: '#FEF08A' }));
    const rimMat = track(new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.3, metalness: 0.7 }));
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
    for (const [bx, bz, ry] of [[1.5, 21.8, 0.3], [7.8, 22.6, -0.2], [16.5, 31.2, 0], [21.8, 31.2, 0]] as Array<[number, number, number]>) {
      const b = buildSchoolBus(busBodyMat);
      b.position.set(bx, 0.16, bz);
      b.rotation.y = ry;
      scene.add(b);
      addContactAO(scene, bx, 0.17, bz, 4.6, 2.8);
    }

    // Moving Shuttle Vehicles cruising Front Boulevard & East Ring Road
    const movingShuttle1 = buildSchoolBus(busBodyMat);
    movingShuttle1.position.set(-28, 0.16, 37);
    scene.add(movingShuttle1);
    const movingCarMat = track(new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.3, metalness: 0.4 }));
    const movingCar = buildSchoolBus(movingCarMat);
    movingCar.scale.set(0.75, 0.72, 0.82);
    movingCar.position.set(34, 0.16, 12);
    movingCar.rotation.y = Math.PI / 2;
    scene.add(movingCar);

    // D. TELECOM & INTERNET TOWER ON ELEVATED RIDGE (35, 0, -12) — Environmental skyline realism
    const towerGroup = new THREE.Group();
    towerGroup.position.set(35, 0, -12);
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

    // E. STUDENT GAMING & ESPORTS ARENA (-32, 0, -22)
    const gaming = new THREE.Group();
    gaming.position.set(-32, 0, -22);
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
    const gamingSignTex = track(createSignTexture('LOGIC & QUIZ HALL', 'LEARNING GAMES', '#0A1628', '#FFFFFF', '#06B6D4'));
    const gamingSign = new THREE.Mesh(
      track(new THREE.PlaneGeometry(3.8, 0.85)),
      track(new THREE.MeshBasicMaterial({ map: gamingSignTex })),
    );
    gamingSign.position.set(0, 3.0, 3.22);
    gamingSign.userData.facilityId = 'gaming-arena';
    gaming.add(gamingSign);
    scene.add(gaming);

    // F. VR & IMMERSIVE INNOVATION LAB (32, 0, -26)
    const vrLab = new THREE.Group();
    vrLab.position.set(32, 0, -26);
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
    const vrSignTex = track(createSignTexture('3D STEM STUDIO', 'INTERACTIVE LABS', '#0A1628', '#FFFFFF', '#6366F1'));
    const vrSign = new THREE.Mesh(
      track(new THREE.PlaneGeometry(3.6, 0.8)),
      track(new THREE.MeshBasicMaterial({ map: vrSignTex })),
    );
    vrSign.position.set(0, 2.5, 4.58);
    vrSign.userData.facilityId = 'vr-lab';
    vrLab.add(vrSign);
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
      const fSignTex = track(
        createSignTexture(
          fac.shortLabel,
          fac.status === 'planned' ? 'COMING SOON' : fac.category.toUpperCase(),
          '#0A1628',
          '#FFFFFF',
          fac.accentColor,
        ),
      );
      const fSign = new THREE.Mesh(
        track(new THREE.PlaneGeometry(3.2, 0.74)),
        track(new THREE.MeshBasicMaterial({ map: fSignTex })),
      );
      fSign.position.set(0, 2.5, 2.15);
      fSign.userData.facilityId = fac.id;
      fg.add(fSign);
      scene.add(fg);
    });

    // H. STUDENT PROGRESSION LAND PLOTS DISTRICT (West Cul-de-Sac: Stage 0–3)
    const stakeMatrices: THREE.Matrix4[] = [];
    STUDENT_LAND_PLOTS.forEach((plot) => {
      const pg = new THREE.Group();
      pg.position.set(plot.position.x, 0, plot.position.z);
      // Cleared manicured parcel base
      const parcel = makeMesh(
        pg,
        new THREE.BoxGeometry(6.8, 0.14, 6.2),
        track(new THREE.MeshStandardMaterial({ color: plot.stage === 0 ? '#7ec86c' : '#94d182', roughness: 0.9 })),
        { cast: false, plotId: plot.id },
      );
      parcel.position.y = 0.12;
      clickableMeshes.push(parcel);

      // 4 corner stakes recorded for InstancedMesh
      for (const [sx, sz] of [[-3.1, -2.8], [3.1, -2.8], [-3.1, 2.8], [3.1, 2.8]]) {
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

      const pSignTex = track(
        createSignTexture(
          plot.label.toUpperCase(),
          `STAGE ${plot.stage} · ${plot.isPrivate ? 'PRIVATE' : 'PUBLIC'}`,
          '#0A1628',
          '#FFFFFF',
          plot.isPrivate ? '#F59E0B' : '#22C55E',
        ),
      );
      const pSign = new THREE.Mesh(
        track(new THREE.PlaneGeometry(2.6, 0.65)),
        track(new THREE.MeshBasicMaterial({ map: pSignTex })),
      );
      pSign.position.set(0, 1.2, 3.05);
      pSign.userData.plotId = plot.id;
      pg.add(pSign);
      scene.add(pg);
    });

    // Instanced Plot Corner Stakes
    if (stakeMatrices.length > 0) {
      const stakeGeo = track(new THREE.CylinderGeometry(0.06, 0.06, 0.65, 6));
      const stakeInst = new THREE.InstancedMesh(stakeGeo, goldMat, stakeMatrices.length);
      stakeMatrices.forEach((mat, i) => stakeInst.setMatrixAt(i, mat));
      scene.add(stakeInst);
    }

    // I. ATHLETICS TRACK, PITCH & AQUATIC POOL (0, 0, -36)
    const sports = new THREE.Group();
    sports.position.set(0, 0, -36);
    const trackSurface = makeMesh(
      sports,
      new THREE.CylinderGeometry(8.6, 8.6, 0.12, 36),
      track(new THREE.MeshStandardMaterial({ color: '#c84b31', roughness: 0.85 })),
      { cast: false, facilityId: 'sports-pitch' },
    );
    trackSurface.scale.set(1.42, 1, 0.75);
    trackSurface.position.y = 0.14;
    clickableMeshes.push(trackSurface);
    const pitchTex = track(createPitchTexture());
    const pitch = makeMesh(
      sports,
      new THREE.BoxGeometry(11.4, 0.14, 6.2),
      track(new THREE.MeshStandardMaterial({ map: pitchTex, roughness: 0.9 })),
      { cast: false, facilityId: 'sports-pitch' },
    );
    pitch.position.y = 0.16;
    clickableMeshes.push(pitch);
    makeMesh(sports, new THREE.BoxGeometry(5.2, 0.16, 3.2), warmStoneMat, { cast: false }).position.set(0, 0.16, 6.4);
    makeMesh(sports, new THREE.BoxGeometry(4.4, 0.18, 2.4), waterShaderMat, { cast: false }).position.set(0, 0.18, 6.4);
    scene.add(sports);

    // 6. INSTANCED TREES, STREETLAMPS & BENCHES (Ultra-Low Draw Calls)
    const treeCoords: Array<[number, number, number]> = [];
    for (let ring = 0; ring < 48; ring++) {
      const ang = (ring / 48) * Math.PI * 2;
      const rad = 52 + (ring % 3) * 9;
      const tx = Math.cos(ang) * rad;
      const tz = Math.sin(ang) * rad - 4;
      if (Math.abs(tx) < 10 && tz > 20) continue;
      treeCoords.push([tx, tz, 0.9 + (ring % 4) * 0.18]);
    }
    const innerTrees: Array<[number, number, number]> = [
      [-4.5, 35, 1.0], [4.5, 35, 1.0], [-4.5, 47, 1.05], [4.5, 47, 1.05], [-4.5, 60, 1.1], [4.5, 60, 1.1],
      [-14, 28, 1.0], [14, 28, 1.0], [-25, 20, 0.95], [25, 20, 0.95], [-25, 8, 1.0], [25, 8, 1.0],
      [-25, -6, 1.05], [25, -6, 1.05], [-5.5, 11, 0.9], [5.5, 11, 0.9], [-6.5, -2, 0.95], [6.5, -2, 0.95],
    ];
    const allTrees = [...treeCoords, ...innerTrees];
    const trunkGeo = track(new THREE.CylinderGeometry(0.14, 0.22, 1.5, 6));
    const trunkMat = track(new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.9 }));
    const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, allTrees.length);
    trunkInst.castShadow = true;

    const canopyGeo = track(new THREE.IcosahedronGeometry(1.25, 1));
    const canopyMat = track(new THREE.MeshStandardMaterial({ color: '#4CA844', roughness: 0.82 }));
    const deciduousList = allTrees.filter((_, idx) => idx % 3 !== 0);
    const canopyInst = new THREE.InstancedMesh(canopyGeo, canopyMat, deciduousList.length);
    canopyInst.castShadow = true;

    const cypressGeo = track(new THREE.IcosahedronGeometry(1.15, 1));
    const cypressMat = track(new THREE.MeshStandardMaterial({ color: '#E09132', roughness: 0.82 }));
    const cypressList = allTrees.filter((_, idx) => idx % 3 === 0);
    const cypressInst = new THREE.InstancedMesh(cypressGeo, cypressMat, cypressList.length);
    cypressInst.castShadow = true;

    allTrees.forEach(([x, z, s], idx) => {
      dummy.position.set(x, 0.12 + 0.75 * s, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(idx, dummy.matrix);
    });
    deciduousList.forEach(([x, z, s], idx) => {
      dummy.position.set(x, 0.12 + 2.2 * s, z);
      dummy.rotation.set(0, idx * 0.7, 0);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      canopyInst.setMatrixAt(idx, dummy.matrix);
    });
    cypressList.forEach(([x, z, s], idx) => {
      dummy.position.set(x, 0.12 + 2.7 * s, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      cypressInst.setMatrixAt(idx, dummy.matrix);
    });
    scene.add(trunkInst, canopyInst, cypressInst);

    // Instanced Campus Streetlamps
    const lampCoords: Array<[number, number]> = [];
    for (let z = -34; z <= 32; z += 11) {
      lampCoords.push([-3.6, z], [3.6, z]);
    }
    const lampPoleInst = new THREE.InstancedMesh(track(new THREE.CylinderGeometry(0.06, 0.08, 3.2, 6)), darkSteelMat, lampCoords.length);
    const lampHeadMat = track(new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#f59e0b', emissiveIntensity: 0.6 }));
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
    const jacketColors = ['#1d4ed8', '#0f766e', '#b45309', '#7e22ce', '#be123c', '#0369a1'];
    const trouserMat = track(new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.85 }));

    const walkers: Array<{
      root: THREE.Group;
      leftLeg: THREE.Object3D;
      rightLeg: THREE.Object3D;
      leftArm: THREE.Object3D;
      rightArm: THREE.Object3D;
      minZ: number;
      maxZ: number;
      speed: number;
      phase: number;
    }> = [];

    const createHuman = (i: number, isEducator = false) => {
      const root = new THREE.Group();
      const sMat = track(new THREE.MeshStandardMaterial({ color: skinColors[i % skinColors.length], roughness: 0.7 }));
      const topMat = track(
        new THREE.MeshStandardMaterial({ color: isEducator ? '#0f172a' : jacketColors[i % jacketColors.length], roughness: 0.7 }),
      );
      root.scale.setScalar(isEducator ? 1.08 : 0.92 + (i % 3) * 0.06);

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

    for (let i = 0; i < 20; i++) {
      const rig = createHuman(i, i % 5 === 0);
      const laneX = ((i % 4) - 1.5) * 1.15;
      const minZ = -28 + (i % 3) * 4;
      const maxZ = 28 - (i % 3) * 3;
      rig.root.position.set(laneX, 0.2, minZ + ((i * 7) % 30));
      walkers.push({ ...rig, minZ, maxZ, speed: 1.15 + (i % 4) * 0.22, phase: i * 1.3 });
    }

    // Active students inside Gaming Arena & VR Lab + Quad clusters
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
    explorerRig.root.position.set(0, 0.22, 22);
    explorerRig.root.rotation.y = Math.PI;
    const keysPressed = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => keysPressed.add(e.key.toLowerCase());
    const onKeyUp = (e: KeyboardEvent) => keysPressed.delete(e.key.toLowerCase());
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    // 8. AUTOMATIC CINEMATIC STORY SPLINE (Balanced Framing + Responsive Glide)
    const camSpline = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-14, 24, 54),     // A: Arrival — High architectural 3/4 view showcasing L-Shape Elementary, U-Shape Junior, 3-Wing Brick Senior High & buses
      new THREE.Vector3(6, 17.5, 34),     // B: Close-up across Elementary L-Wing, Senior Brick Hall & IGCSE Pavilion
      new THREE.Vector3(-8, 16.5, 22),    // C: Junior U-Shaped Courtyard & Sports Track Overview
      new THREE.Vector3(-10, 12.0, -4),   // D: Library Rotunda & Science Observatory
      new THREE.Vector3(-6, 6.5, 16),     // E: Staff Quarters & Promenade Walkers
      new THREE.Vector3(-10, 12.0, -14),  // F: Mid-Range Campus Programs
      new THREE.Vector3(10, 16.0, -46),   // G: Admissions — Golden Hour Panorama
    ]);
    const lookSpline = new THREE.CatmullRomCurve3([
      new THREE.Vector3(5, 1.5, 0),
      new THREE.Vector3(8, 2.0, 2),
      new THREE.Vector3(-14, 2.0, -12),
      new THREE.Vector3(2, 2.2, -26),
      new THREE.Vector3(-18, 2.0, 0),
      new THREE.Vector3(4, 2.0, -20),
      new THREE.Vector3(2, 2.2, -4),
    ]);
    const fovCurve = [42, 39, 40, 40, 46, 42, 44];

    // Closed Seamless Aerial Drone Auto-Tour Spline (Sweeps gently around entire school grounds)
    const ambientCamSpline = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-14, 24, 54),   // Hero start over South Boulevard & Elementary L-Wing
        new THREE.Vector3(24, 18.5, 44),  // Glide across Yellow School Buses & IGCSE Hall
        new THREE.Vector3(44, 17.5, 6),   // Sweep past Brick 3-Wing Senior High Academy
        new THREE.Vector3(22, 19.0, -48), // Rise over WAEC/NECO & Science Observatory
        new THREE.Vector3(-24, 18.0, -42),// Pass over River Canal, Grand Library & Sports Pitch
        new THREE.Vector3(-42, 17.5, 8),  // Glide past Junior U-Wing Courtyard & Staff Quarters
        new THREE.Vector3(-34, 21.0, 38), // Sweep past Admin Clock Tower & Adult Study Hall back to Gate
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
      if (e.target !== renderer.domElement) return;
      isDragging = true;
      dragMoved = false;
      downPtrX = e.clientX;
      downPtrY = e.clientY;
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;
    };

    let lastHoverMs = 0;
    const handlePointerMove = (e: PointerEvent) => {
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

    // Touch-swipe camera orbit when interacting directly on canvas
    let lastTouchX = 0;
    let lastTouchY = 0;
    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        lastTouchX = e.touches[0].clientX;
        lastTouchY = e.touches[0].clientY;
      }
    };
    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        const dx = e.touches[0].clientX - lastTouchX;
        const dy = e.touches[0].clientY - lastTouchY;
        if (Math.hypot(dx, dy) > 4) onUserInteractRef.current?.();
        lastInteractMs = performance.now();
        dragYaw -= dx * 0.006;
        dragPitch = Math.max(-0.4, Math.min(0.6, dragPitch + dy * 0.004));
        lastTouchX = e.touches[0].clientX;
        lastTouchY = e.touches[0].clientY;
      }
    };

    const handleWheel = (e: WheelEvent) => {
      // Allow normal page scroll, and gently reflect wheel velocity in manual angle zoom
      if (angleRef.current !== 'story') {
        zoomDelta = Math.max(-18, Math.min(22, zoomDelta + e.deltaY * 0.02));
      }
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerup', handlePointerUp);
    dom.addEventListener('touchstart', handleTouchStart, { passive: true });
    dom.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('wheel', handleWheel, { passive: true });

    let targetProgress = 0;
    let currentProgress = 0;
    let rafId = 0;
    let paceTimerId = 0;
    let disposed = false;
    let paused = false;

    const currentLookAt = new THREE.Vector3(-4, 2.4, 10);
    const tmpPos = new THREE.Vector3();
    const tmpLook = new THREE.Vector3();

    let cachedMaxScroll = 1;
    const refreshMaxScroll = () => {
      cachedMaxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
    };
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
    };

    const WAYPOINT_COMPLEX_IDS = [
      'elementary-complex',
      'junior-complex',
      'senior-complex',
      'igcse-prep',
      'waec-prep',
      'adult-education',
      'staff-quarters',
    ];
    const waypointConfigs = WAYPOINT_COMPLEX_IDS.map((cid) => complexMap.get(cid))
      .filter((c): c is CampusComplex => Boolean(c))
      .map((c) => ({
        id: c.id,
        label: c.shortLabel,
        subtitle: c.wingBadge,
        accentColor: c.accentColor,
        anchor: new THREE.Vector3(c.position.x, c.id === 'senior-complex' ? 7.2 : 6.4, c.position.z),
      }));

    const animate = () => {
      if (disposed || paused) {
        rafId = 0;
        return;
      }
      const frameStart = performance.now();

      const dt = Math.min(clock.getDelta(), 0.1);
      if (!reducedRef.current) elapsed += dt;

      const scrollDamp = reducedRef.current ? 1 : 1 - Math.exp(-16 * dt);
      const camDamp = reducedRef.current ? 1 : 1 - Math.exp(-12 * dt);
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
        desiredFov = 54;
        tmpLook.set(0, 0, -4);
        tmpPos.set(0.01, 95 + zoomDelta, -3.99);
      } else if (angleMode === 'drone') {
        desiredFov = 46 + baseMobileBoost;
        tmpLook.set(0, 2, -2);
        tmpPos.set(28, 28 + zoomDelta * 0.6, 54);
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
      } else if (targetKey && angleMode === 'story') {
        desiredFov = 42 + baseMobileBoost;
        // Shift lookAt slightly right so the zoomed building sits unobstructed left of the side card
        tmpLook.set(focusX + 2.4, 2.2, focusZ);
        tmpPos.set(focusX + (focusX < 0 ? 7.5 : -7.5), 8.2, focusZ + 12.5);
      } else if (autoTourRef.current && !isDragging && performance.now() - lastInteractMs > 3000 && currentProgress < 0.045 && !reducedRef.current) {
        // Seamless closed-loop aerial drone tour around all complexes when un-scrolled (~31s full campus orbit)
        const tourT = (elapsed * 0.032) % 1;
        desiredFov = 42 + baseMobileBoost;
        ambientCamSpline.getPointAt(tourT, tmpPos);
        ambientLookSpline.getPointAt(tourT, tmpLook);
      } else {
        camSpline.getPointAt(currentProgress, tmpPos);
        lookSpline.getPointAt(currentProgress, tmpLook);
        if (autoTourRef.current && !isDragging && performance.now() - lastInteractMs > 1500 && !reducedRef.current) {
          tmpPos.x += Math.sin(elapsed * 0.35) * 1.4;
          tmpPos.y += Math.cos(elapsed * 0.28) * 0.45;
        }
      }

      // Apply subtle pointer parallax + user drag-orbit
      if (angleMode !== 'birdseye' && angleMode !== 'ots') {
        const dx = tmpPos.x - tmpLook.x;
        const dz = tmpPos.z - tmpLook.z;
        const totalYaw = dragYaw + (isDragging ? 0 : pointerNormX * 0.06);
        const cosY = Math.cos(totalYaw);
        const sinY = Math.sin(totalYaw);
        tmpPos.x = tmpLook.x + dx * cosY - dz * sinY;
        tmpPos.z = tmpLook.z + dx * sinY + dz * cosY;
        tmpPos.y = Math.max(0.55, tmpPos.y + (dragPitch * 18 - (isDragging ? 0 : pointerNormY * 1.2)));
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
        sun.intensity = 2.45 - duskFactor * 0.85;
        hemi.intensity = 0.85 - duskFactor * 0.38;
        waterUniforms.uDusk.value = duskFactor;
        glassMat.emissive.setHex(duskFactor > 0.4 ? 0xf59e0b : 0x0284c7);
        glassMat.emissiveIntensity = 0.14 + duskFactor * 0.48;
        lampHeadMat.emissiveIntensity = 0.4 + duskFactor * 1.6;
      }

      if (!reducedRef.current) {
        waterUniforms.uTime.value = elapsed;

        // Blinking Telecom Aviation Beacon
        const pulse = (Math.sin(elapsed * 4.5) + 1) * 0.5;
        beaconRedMat.emissiveIntensity = 0.3 + pulse * 2.4;

        // Animated Pond Water Ripple
        const rScale = 0.8 + ((elapsed * 0.45) % 1) * 2.2;
        rippleRing.scale.set(rScale, rScale, 1);

        // LOD: skip limb animation in Macro birdseye/panorama
        const skipLimb = angleMode === 'birdseye' || angleMode === 'panorama';
        for (const wkr of walkers) {
          const span = wkr.maxZ - wkr.minZ;
          const distWalked = (elapsed * wkr.speed + wkr.phase) % (span * 2);
          const forward = distWalked <= span;
          wkr.root.position.z = forward ? wkr.minZ + distWalked : wkr.maxZ - (distWalked - span);
          wkr.root.rotation.y = forward ? 0 : Math.PI;
          if (!skipLimb) {
            const swing = Math.sin(elapsed * wkr.speed * 5.2 + wkr.phase) * 0.5;
            wkr.leftLeg.rotation.x = swing;
            wkr.rightLeg.rotation.x = -swing;
            wkr.leftArm.rotation.x = -swing * 0.7;
            wkr.rightArm.rotation.x = swing * 0.7;
          }
        }

        // Smooth moving vehicles along perimeter roads
        movingShuttle1.position.x = ((elapsed * 4.2 + 52) % 104) - 52;
        movingCar.position.z = 35 - ((elapsed * 5.6) % 76);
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
        onReadyRef.current?.();
      }

      if (!disposed && !paused) {
        const renderMs = performance.now() - frameStart;
        if (renderMs > 22) {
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
      window.removeEventListener('wheel', handleWheel);
      document.removeEventListener('visibilitychange', syncPlayback);
      for (const d of disposables) d.dispose();
      renderer.dispose();
      if (dom.parentNode === container) {
        container.removeChild(dom);
      }
    };
  }, [onWebGLError]);

  return <div ref={containerRef} aria-hidden="true" className="fixed inset-0 z-0 pointer-events-auto touch-pan-y" />;
}
