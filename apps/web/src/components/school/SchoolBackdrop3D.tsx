'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  CAMPUS_FACILITIES,
  SCHOOL_GRADES,
  getGradeCampusPosition,
  type GradeBuilding,
} from '@/lib/school/grades';

export interface SchoolBackdrop3DProps {
  selectedGradeId?: string | null;
  zoomOffset?: number;
  orbitOffset?: number;
  forceDusk?: boolean | null;
  isActive?: boolean;
  onSelectGrade?: (grade: GradeBuilding) => void;
  onHoverGrade?: (grade: GradeBuilding | null, pos?: { x: number; y: number }) => void;
  onWebGLError?: () => void;
  onLowPerformance?: () => void;
}

function makeSignTexture(title: string, subtitle: string, bgHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#060E1C';
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = bgHex;
    ctx.fillRect(4, 4, 248, 56);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 21px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 128, 24);
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillStyle = '#F8FAFC';
    ctx.fillText(subtitle, 128, 46);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function SchoolBackdrop3D({
  selectedGradeId = null,
  zoomOffset = 0,
  orbitOffset = 0,
  forceDusk = null,
  isActive = true,
  onSelectGrade,
  onHoverGrade,
  onWebGLError,
  onLowPerformance,
}: SchoolBackdrop3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const selectedIdRef = useRef<string | null>(selectedGradeId);
  const zoomOffsetRef = useRef<number>(zoomOffset);
  const orbitOffsetRef = useRef<number>(orbitOffset);
  const forceDuskRef = useRef<boolean | null>(forceDusk);
  const isActiveRef = useRef<boolean>(isActive);
  const syncPlaybackRef = useRef<(() => void) | null>(null);
  const onSelectRef = useRef(onSelectGrade);
  const onHoverRef = useRef(onHoverGrade);

  useEffect(() => {
    selectedIdRef.current = selectedGradeId;
  }, [selectedGradeId]);

  useEffect(() => {
    zoomOffsetRef.current = zoomOffset;
  }, [zoomOffset]);

  useEffect(() => {
    orbitOffsetRef.current = orbitOffset;
  }, [orbitOffset]);

  useEffect(() => {
    forceDuskRef.current = forceDusk;
  }, [forceDusk]);

  useEffect(() => {
    onSelectRef.current = onSelectGrade;
    onHoverRef.current = onHoverGrade;
  }, [onSelectGrade, onHoverGrade]);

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
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = false;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const daySky = new THREE.Color('#CBE6FF');
    const duskSky = new THREE.Color('#091326');
    const currentSky = daySky.clone();
    scene.background = currentSky;
    scene.fog = new THREE.Fog(currentSky.getHex(), 55, 175);

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.2, 260);
    camera.position.set(16, 20, 48);

    // Three-point Architectural Lighting
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x86efac, 0.95);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff7e0, 1.25);
    sun.position.set(36, 48, 30);
    scene.add(sun);
    const fillLight = new THREE.DirectionalLight(0xbfdbfe, 0.45);
    fillLight.position.set(-30, 18, -24);
    scene.add(fillLight);

    // Shared Materials
    const outlineMat = track(new THREE.LineBasicMaterial({ color: 0x060e1c }));
    const creamWallMat = track(new THREE.MeshLambertMaterial({ color: 0xf8fafc }));
    const warmBrickMat = track(new THREE.MeshLambertMaterial({ color: 0xfef3c7 }));
    const stonePlinthMat = track(new THREE.MeshLambertMaterial({ color: 0xcbd5e1 }));
    const darkNavyMat = track(new THREE.MeshLambertMaterial({ color: 0x060e1c }));
    const goldMat = track(new THREE.MeshPhongMaterial({ color: 0xf5c518, shininess: 60 }));
    const whiteMat = track(new THREE.MeshLambertMaterial({ color: 0xffffff }));
    const asphaltMat = track(new THREE.MeshLambertMaterial({ color: 0x334155 }));
    const woodMat = track(new THREE.MeshLambertMaterial({ color: 0x92400e }));
    const leafMat1 = track(new THREE.MeshLambertMaterial({ color: 0x16a34a }));
    const leafMat2 = track(new THREE.MeshLambertMaterial({ color: 0x15803d }));
    const hillMat = track(new THREE.MeshLambertMaterial({ color: 0xa7dfc0 }));
    const shadowDiscMat = track(
      new THREE.MeshBasicMaterial({ color: 0x060e1c, transparent: true, opacity: 0.14 }),
    );
    const glassMat = track(
      new THREE.MeshPhongMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.12,
        shininess: 95,
        specular: 0xffffff,
      }),
    );

    const windowDayColor = new THREE.Color('#BAE6FD');
    const windowDuskColor = new THREE.Color('#FFD166');
    const windowMat = track(new THREE.MeshBasicMaterial({ color: windowDayColor.clone() }));

    const dayLawnColor = new THREE.Color('#C1ECD2');
    const duskLawnColor = new THREE.Color('#10261D');
    const lawnMat = track(new THREE.MeshLambertMaterial({ color: dayLawnColor.clone() }));

    const addPart = (
      parent: THREE.Object3D,
      geometry: THREE.BufferGeometry,
      material: THREE.Material,
      options?: { outline?: boolean; gradeId?: string },
    ) => {
      track(geometry);
      const mesh = new THREE.Mesh(geometry, material);
      if (options?.gradeId) mesh.userData.gradeId = options.gradeId;
      if (options?.outline) {
        const edges = track(new THREE.EdgesGeometry(geometry));
        mesh.add(new THREE.LineSegments(edges, outlineMat));
      }
      parent.add(mesh);
      return mesh;
    };

    // 1. Vast Unconstrained Terrain & Rolling Horizon Hills
    const ground = new THREE.Mesh(track(new THREE.PlaneGeometry(480, 480)), lawnMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, 0, -10);
    scene.add(ground);

    for (let i = 0; i < 18; i++) {
      const angle = (i / 18) * Math.PI * 2;
      const dist = 95 + (i % 3) * 22;
      const hill = new THREE.Mesh(
        track(new THREE.SphereGeometry(18 + (i % 4) * 6, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2)),
        hillMat,
      );
      hill.scale.set(1.6, 0.35, 1.3);
      hill.position.set(Math.cos(angle) * dist, -0.5, Math.sin(angle) * dist - 10);
      scene.add(hill);
    }

    // 2. Perimeter Asphalt Road Loop + Drop-off Roundabout
    const roadNorth = new THREE.Mesh(track(new THREE.BoxGeometry(58, 0.05, 5.4)), asphaltMat);
    roadNorth.position.set(0, 0.025, 31);
    scene.add(roadNorth);

    const roadSouth = new THREE.Mesh(track(new THREE.BoxGeometry(58, 0.05, 5.4)), asphaltMat);
    roadSouth.position.set(0, 0.025, -45);
    scene.add(roadSouth);

    const roadWest = new THREE.Mesh(track(new THREE.BoxGeometry(5.4, 0.05, 81.4)), asphaltMat);
    roadWest.position.set(-26.3, 0.025, -7);
    scene.add(roadWest);

    const roadEast = new THREE.Mesh(track(new THREE.BoxGeometry(5.4, 0.05, 81.4)), asphaltMat);
    roadEast.position.set(26.3, 0.025, -7);
    scene.add(roadEast);

    // Entrance Roundabout Plaza
    const roundabout = new THREE.Mesh(
      track(new THREE.CylinderGeometry(5.2, 5.2, 0.06, 28)),
      asphaltMat,
    );
    roundabout.position.set(0, 0.03, 35.5);
    scene.add(roundabout);
    const roundaboutIsland = new THREE.Mesh(
      track(new THREE.CylinderGeometry(2.4, 2.4, 0.25, 24)),
      lawnMat,
    );
    roundaboutIsland.position.set(0, 0.12, 35.5);
    scene.add(roundaboutIsland);

    // Lane markings & Zebra Crosswalk
    for (let x = -22; x <= 22; x += 4) {
      const d1 = new THREE.Mesh(track(new THREE.BoxGeometry(1.8, 0.06, 0.2)), whiteMat);
      d1.position.set(x, 0.03, 31);
      scene.add(d1);
      const d2 = new THREE.Mesh(track(new THREE.BoxGeometry(1.8, 0.06, 0.2)), whiteMat);
      d2.position.set(x, 0.03, -45);
      scene.add(d2);
    }
    for (let cx = -2.4; cx <= 2.4; cx += 0.9) {
      const stripe = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 0.06, 3.6)), whiteMat);
      stripe.position.set(cx, 0.035, 31);
      scene.add(stripe);
    }

    // Walkways & Central Courtyard Quad
    const walkwayMat = track(new THREE.MeshLambertMaterial({ color: 0xe2e8f0 }));
    const centralAve = new THREE.Mesh(track(new THREE.BoxGeometry(4.6, 0.06, 62)), walkwayMat);
    centralAve.position.set(0, 0.03, -2);
    scene.add(centralAve);
    for (const zCross of [14, 2, -10, -22, -34]) {
      const cross = new THREE.Mesh(track(new THREE.BoxGeometry(38, 0.06, 2.8)), walkwayMat);
      cross.position.set(0, 0.03, zCross);
      scene.add(cross);
    }

    // Lake + Wooden Arch Bridge (z = -10)
    const pondRim = new THREE.Mesh(
      track(new THREE.CylinderGeometry(5.2, 5.2, 0.06, 28)),
      track(new THREE.MeshLambertMaterial({ color: 0xfde68a })),
    );
    pondRim.position.set(0, 0.03, -10);
    pondRim.scale.set(1.35, 1, 0.85);
    scene.add(pondRim);

    const waterMat = track(
      new THREE.MeshPhongMaterial({ color: 0x38bdf8, shininess: 110, specular: 0xffffff }),
    );
    const pondWater = new THREE.Mesh(track(new THREE.CylinderGeometry(4.5, 4.5, 0.08, 28)), waterMat);
    pondWater.position.set(0, 0.045, -10);
    pondWater.scale.set(1.35, 1, 0.85);
    scene.add(pondWater);

    // Wooden Bridge across the lake
    const bridge = addPart(scene, new THREE.BoxGeometry(2.2, 0.2, 7.6), woodMat, { outline: true });
    bridge.position.set(0, 0.28, -10);

    // 3. Central Clock Tower & Sunken Quad
    const quadCircle = new THREE.Mesh(
      track(new THREE.CylinderGeometry(5.8, 5.8, 0.08, 28)),
      walkwayMat,
    );
    quadCircle.position.set(0, 0.04, 2);
    scene.add(quadCircle);

    const clockTower = new THREE.Group();
    clockTower.position.set(0, 0, 2);
    addPart(clockTower, new THREE.BoxGeometry(2.8, 0.5, 2.8), stonePlinthMat, { outline: true }).position.y = 0.25;
    addPart(clockTower, new THREE.BoxGeometry(2.1, 7.2, 2.1), creamWallMat, { outline: true }).position.y = 4.1;
    const spire = addPart(
      clockTower,
      new THREE.ConeGeometry(1.75, 2.4, 4),
      track(new THREE.MeshLambertMaterial({ color: 0x1d4ed8 })),
      { outline: true },
    );
    spire.rotation.y = Math.PI / 4;
    spire.position.y = 8.9;
    const dial = new THREE.Mesh(track(new THREE.CylinderGeometry(0.75, 0.75, 0.16, 20)), whiteMat);
    dial.rotation.x = Math.PI / 2;
    dial.position.set(0, 6.2, 1.08);
    clockTower.add(dial);
    const minHand = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.56, 0.06)), darkNavyMat);
    minHand.position.set(0, 6.4, 1.18);
    clockTower.add(minHand);
    scene.add(clockTower);

    // 4. Main Entrance Gatehouse & Archway
    const gateGroup = new THREE.Group();
    gateGroup.position.set(0, 0, 27);
    addPart(gateGroup, new THREE.BoxGeometry(1.3, 5.0, 1.3), stonePlinthMat, { outline: true }).position.set(-4.2, 2.5, 0);
    addPart(gateGroup, new THREE.BoxGeometry(1.3, 5.0, 1.3), stonePlinthMat, { outline: true }).position.set(4.2, 2.5, 0);
    addPart(gateGroup, new THREE.BoxGeometry(10.0, 1.15, 1.4), goldMat, { outline: true }).position.set(0, 5.3, 0);
    const gateSign = new THREE.Mesh(
      track(new THREE.PlaneGeometry(5.6, 0.85)),
      track(
        new THREE.MeshBasicMaterial({
          map: track(makeSignTexture('EDVOURA SCHOOL', 'GRADES 1 – 12 CAMPUS', '#060E1C')),
        }),
      ),
    );
    gateSign.position.set(0, 5.3, 0.72);
    gateGroup.add(gateSign);
    addPart(gateGroup, new THREE.BoxGeometry(2.5, 2.3, 2.1), creamWallMat, { outline: true }).position.set(-6.5, 1.15, 0);
    addPart(gateGroup, new THREE.BoxGeometry(2.8, 0.3, 2.4), darkNavyMat).position.set(-6.5, 2.45, 0);
    scene.add(gateGroup);

    // 5. Distinct Architectural Buildings (Explorer Pavilions, Builder Colonnades, Achiever Glass Wings)
    const clickableMeshes: THREE.Object3D[] = [];
    const buildingGroups: Array<{ id: string; grade: GradeBuilding; group: THREE.Group }> = [];
    const winGeo = track(new THREE.BoxGeometry(0.75, 0.72, 0.08));

    const buildSchoolBuilding = (opts: {
      x: number;
      z: number;
      width: number;
      height: number;
      depth: number;
      floors: number;
      accentHex: string;
      signTitle: string;
      signSub: string;
      style: 'explorer' | 'builder' | 'achiever' | 'facility';
      gradeId?: string;
      hasDome?: boolean;
      hasSolar?: boolean;
    }) => {
      const g = new THREE.Group();
      g.position.set(opts.x, 0, opts.z);
      g.rotation.y = opts.x < 0 ? 0.14 : opts.x > 0 ? -0.14 : 0;

      const accentMat = track(new THREE.MeshLambertMaterial({ color: opts.accentHex }));

      // Ground contact shadow
      const shadow = new THREE.Mesh(
        track(new THREE.PlaneGeometry(opts.width + 1.6, opts.depth + 1.6)),
        shadowDiscMat,
      );
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.set(0.35, 0.02, 0.35);
      g.add(shadow);

      // Stone Plinth
      addPart(g, new THREE.BoxGeometry(opts.width + 0.5, 0.4, opts.depth + 0.5), stonePlinthMat, {
        outline: true,
        gradeId: opts.gradeId,
      }).position.y = 0.2;

      // Main Facade (Warm cream for Explorer/Builder, sleek cream+glass curtain wall for Achiever)
      const bodyMat = opts.style === 'explorer' ? warmBrickMat : creamWallMat;
      const body = addPart(g, new THREE.BoxGeometry(opts.width, opts.height, opts.depth), bodyMat, {
        outline: true,
        gradeId: opts.gradeId,
      });
      body.position.y = 0.4 + opts.height / 2;
      if (opts.gradeId) clickableMeshes.push(body);

      // Achiever Glass Curtain-Wall Wing
      if (opts.style === 'achiever') {
        const glassWing = addPart(
          g,
          new THREE.BoxGeometry(opts.width * 0.55, opts.height * 0.85, opts.depth + 0.24),
          glassMat,
          { outline: false, gradeId: opts.gradeId },
        );
        glassWing.position.set(opts.width * 0.18, 0.4 + opts.height * 0.48, 0);
        if (opts.gradeId) clickableMeshes.push(glassWing);
      }

      // Covered Portico & Steps
      addPart(g, new THREE.BoxGeometry(2.4, 0.22, 1.15), stonePlinthMat).position.set(
        0,
        0.11,
        opts.depth / 2 + 0.55,
      );
      addPart(g, new THREE.BoxGeometry(2.6, 0.26, 1.4), accentMat, { outline: true }).position.set(
        0,
        2.05,
        opts.depth / 2 + 0.7,
      );
      for (const cx of [-1.0, 1.0]) {
        addPart(g, new THREE.CylinderGeometry(0.11, 0.12, 1.8, 8), whiteMat).position.set(
          cx,
          1.1,
          opts.depth / 2 + 1.15,
        );
      }

      // Entrance Doors
      addPart(g, new THREE.BoxGeometry(1.3, 1.6, 0.14), accentMat, {
        gradeId: opts.gradeId,
      }).position.set(0, 1.15, opts.depth / 2 + 0.06);

      // Glazed Windows
      for (let f = 0; f < opts.floors; f++) {
        for (const wx of [-1.5, -0.55, 0.55, 1.5]) {
          if (f === 0 && Math.abs(wx) < 0.8) continue;
          if (Math.abs(wx) > opts.width / 2 - 0.5) continue;
          const wMesh = new THREE.Mesh(winGeo, windowMat);
          wMesh.position.set(wx, 1.25 + f * 1.25, opts.depth / 2 + 0.05);
          if (opts.gradeId) wMesh.userData.gradeId = opts.gradeId;
          g.add(wMesh);
        }
      }

      // Roof Architecture (Hip roof for Explorer/Builder, modern flat+skylight for Achiever)
      if (opts.style === 'achiever') {
        addPart(g, new THREE.BoxGeometry(opts.width + 0.3, 0.35, opts.depth + 0.3), accentMat, {
          outline: true,
          gradeId: opts.gradeId,
        }).position.y = 0.4 + opts.height + 0.17;
        addPart(g, new THREE.BoxGeometry(2.2, 0.35, 1.6), glassMat).position.y = 0.4 + opts.height + 0.48;
      } else {
        const roof = addPart(
          g,
          new THREE.ConeGeometry(Math.max(opts.width, opts.depth) * 0.76, 1.65, 4),
          accentMat,
          { outline: true, gradeId: opts.gradeId },
        );
        roof.rotation.y = Math.PI / 4;
        roof.position.y = 0.4 + opts.height + 0.82;
        if (opts.gradeId) clickableMeshes.push(roof);
      }

      if (opts.hasDome) {
        addPart(
          g,
          new THREE.SphereGeometry(1.5, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
          goldMat,
          { outline: true },
        ).position.y = 0.4 + opts.height + 1.1;
      }

      if (opts.hasSolar) {
        const solar = addPart(
          g,
          new THREE.BoxGeometry(2.2, 0.1, 1.2),
          track(new THREE.MeshPhongMaterial({ color: 0x1e3a8a, shininess: 90 })),
        );
        solar.rotation.x = 0.35;
        solar.position.set(-0.8, 0.4 + opts.height + 0.55, -0.4);
      }

      // Readable Facade Sign
      const signTex = track(makeSignTexture(opts.signTitle, opts.signSub, opts.accentHex));
      const signPlate = new THREE.Mesh(
        track(new THREE.PlaneGeometry(3.2, 0.78)),
        track(new THREE.MeshBasicMaterial({ map: signTex })),
      );
      signPlate.position.set(0, 2.75, opts.depth / 2 + 0.16);
      if (opts.gradeId) signPlate.userData.gradeId = opts.gradeId;
      g.add(signPlate);

      scene.add(g);
      return g;
    };

    // 12 Individual Grade Buildings
    SCHOOL_GRADES.forEach((grade) => {
      const pos = getGradeCampusPosition(grade.gradeNumber);
      const floors = grade.wing === 'Explorer' ? 1 : grade.wing === 'Builder' ? 2 : 3;
      const height = 2.5 + (floors - 1) * 1.2;
      const style =
        grade.wing === 'Explorer' ? 'explorer' : grade.wing === 'Builder' ? 'builder' : 'achiever';
      const group = buildSchoolBuilding({
        x: pos.x,
        z: pos.z,
        width: 4.9,
        height,
        depth: 4.0,
        floors,
        accentHex: grade.accentColor,
        signTitle: `GRADE ${grade.gradeNumber}`,
        signSub: grade.gemstoneName.toUpperCase(),
        style,
        gradeId: grade.id,
        hasSolar: grade.wing === 'Achiever',
      });
      buildingGroups.push({ id: grade.id, grade, group });
    });

    // Shared Campus Facilities
    CAMPUS_FACILITIES.forEach((fac) => {
      if (fac.id === 'main-gate' || fac.id === 'sports-pitch') return;
      buildSchoolBuilding({
        x: fac.position.x,
        z: fac.position.z,
        width: 5.3,
        height: fac.id === 'admin-hall' ? 3.8 : 3.1,
        depth: 4.2,
        floors: fac.id === 'admin-hall' ? 2 : 1,
        accentHex: fac.accentColor,
        signTitle: fac.shortLabel,
        signSub: fac.status === 'planned' ? 'COMING SOON' : 'FACILITY',
        style: fac.id === 'science-lab' ? 'achiever' : 'facility',
        hasDome: fac.id === 'admin-hall' || fac.id === 'staff-lounge' || fac.id === 'science-lab',
      });
    });

    // 6. 400m Oval Running Track + Soccer Pitch + Stadium Floodlights (0, 0, -34)
    const trackGroup = new THREE.Group();
    trackGroup.position.set(0, 0, -34);
    const trackMat = track(new THREE.MeshLambertMaterial({ color: 0xc2410c }));
    const ovalTrack = new THREE.Mesh(track(new THREE.CylinderGeometry(6.8, 6.8, 0.06, 32)), trackMat);
    ovalTrack.scale.set(1.35, 1, 0.72);
    ovalTrack.position.y = 0.03;
    trackGroup.add(ovalTrack);

    const innerPitch = new THREE.Mesh(
      track(new THREE.BoxGeometry(11.0, 0.08, 6.4)),
      track(new THREE.MeshLambertMaterial({ color: 0x15803d })),
    );
    innerPitch.position.y = 0.04;
    trackGroup.add(innerPitch);
    const midLine = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.09, 6.0)), whiteMat);
    midLine.position.y = 0.045;
    trackGroup.add(midLine);

    // Stadium Floodlights
    const floodMat = track(new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    for (const [fx, fz] of [[-7.2, -4.5], [7.2, -4.5], [-7.2, 4.5], [7.2, 4.5]]) {
      addPart(trackGroup, new THREE.CylinderGeometry(0.1, 0.14, 5.2, 6), darkNavyMat).position.set(fx, 2.6, fz);
      addPart(trackGroup, new THREE.BoxGeometry(1.1, 0.45, 0.25), floodMat).position.set(fx, 5.3, fz);
    }
    scene.add(trackGroup);

    // 7. Layered Trees & Drifting Clouds & Soaring Birds
    const treeCoords = [
      [-21, 22], [-21, 8], [-21, -6], [-21, -20],
      [21, 22], [21, 8], [21, -6], [21, -20],
      [-5, 22], [5, 22], [-5, -16], [5, -16],
      [-33, 18], [33, 12], [-33, -15], [33, -18],
    ];
    for (const [tx, tz] of treeCoords) {
      const tree = new THREE.Group();
      tree.position.set(tx, 0, tz);
      addPart(tree, new THREE.CylinderGeometry(0.18, 0.24, 1.1, 7), woodMat).position.y = 0.55;
      addPart(tree, new THREE.DodecahedronGeometry(0.95, 0), leafMat1).position.y = 1.65;
      addPart(tree, new THREE.DodecahedronGeometry(0.68, 0), leafMat2).position.set(0.45, 1.35, 0.25);
      scene.add(tree);
    }

    const clouds: Array<{ group: THREE.Group; speed: number; baseZ: number }> = [];
    for (let c = 0; c < 6; c++) {
      const cg = new THREE.Group();
      for (let p = 0; p < 3; p++) {
        const puff = new THREE.Mesh(track(new THREE.SphereGeometry(2.6 + p * 0.4, 8, 8)), whiteMat);
        puff.scale.set(1.4, 0.65, 1.0);
        puff.position.set(p * 2.1, (p % 2) * 0.5, 0);
        cg.add(puff);
      }
      cg.position.set(-60 + c * 22, 16 + (c % 3) * 3, -24 + (c % 2) * 32);
      scene.add(cg);
      clouds.push({ group: cg, speed: 1.2 + (c % 3) * 0.5, baseZ: cg.position.z });
    }

    // 8. Moving Vehicles (School Buses + Parent Cars)
    const vehicles: Array<{ group: THREE.Group; offset: number; speed: number }> = [];
    const buildVehicle = (isBus: boolean, colorHex: number) => {
      const v = new THREE.Group();
      const bodyMat = track(new THREE.MeshLambertMaterial({ color: colorHex }));
      if (isBus) {
        addPart(v, new THREE.BoxGeometry(1.5, 1.05, 3.4), bodyMat, { outline: true }).position.y = 0.72;
        addPart(v, new THREE.BoxGeometry(1.42, 0.42, 2.8), windowMat).position.set(0, 0.92, 0.1);
        addPart(v, new THREE.BoxGeometry(0.5, 0.15, 0.4), goldMat).position.set(0, 1.32, 1.1);
      } else {
        addPart(v, new THREE.BoxGeometry(1.3, 0.55, 2.4), bodyMat, { outline: true }).position.y = 0.45;
        addPart(v, new THREE.BoxGeometry(1.15, 0.42, 1.25), windowMat).position.set(0, 0.92, -0.1);
      }
      for (const [wx, wz] of [[-0.68, 0.85], [0.68, 0.85], [-0.68, -0.85], [0.68, -0.85]]) {
        const wheel = addPart(v, new THREE.CylinderGeometry(0.24, 0.24, 0.18, 8), darkNavyMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(wx, 0.24, wz);
      }
      scene.add(v);
      return v;
    };

    vehicles.push({ group: buildVehicle(true, 0xf5c518), offset: 0.0, speed: 0.032 });
    vehicles.push({ group: buildVehicle(true, 0xf5c518), offset: 0.5, speed: 0.032 });
    vehicles.push({ group: buildVehicle(false, 0x1d4ed8), offset: 0.25, speed: 0.044 });
    vehicles.push({ group: buildVehicle(false, 0xdc2626), offset: 0.75, speed: 0.044 });

    const sampleRoadLoop = (t: number) => {
      const p = ((t % 1) + 1) % 1;
      if (p < 0.25) return { x: -26.3 + (p / 0.25) * 52.6, z: 31, rotY: Math.PI / 2 };
      if (p < 0.5) return { x: 26.3, z: 31 - ((p - 0.25) / 0.25) * 76, rotY: Math.PI };
      if (p < 0.75) return { x: 26.3 - ((p - 0.5) / 0.25) * 52.6, z: -45, rotY: -Math.PI / 2 };
      return { x: -26.3, z: -45 + ((p - 0.75) / 0.25) * 76, rotY: 0 };
    };

    // 9. Articulated Walking Students (Simulated Ambient Campus Life)
    const skinTones = [0x8d5524, 0xc68642, 0xf1c27d, 0x6b3e26];
    const outfitColors = [0x1d4ed8, 0xdc2626, 0x15803d, 0x7e22ce, 0x0e7490, 0xb45309];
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

    for (let i = 0; i < 16; i++) {
      const root = new THREE.Group();
      const skinMat = track(new THREE.MeshLambertMaterial({ color: skinTones[i % skinTones.length] }));
      const shirtMat = track(new THREE.MeshLambertMaterial({ color: outfitColors[i % outfitColors.length] }));

      addPart(root, new THREE.BoxGeometry(0.38, 0.48, 0.22), shirtMat).position.y = 0.84;
      addPart(root, new THREE.BoxGeometry(0.28, 0.34, 0.14), goldMat).position.set(0, 0.84, -0.17);
      addPart(root, new THREE.SphereGeometry(0.16, 8, 8), skinMat).position.y = 1.24;
      addPart(root, new THREE.SphereGeometry(0.165, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), darkNavyMat).position.y = 1.27;

      const leftLeg = new THREE.Group();
      leftLeg.position.set(-0.1, 0.6, 0);
      addPart(leftLeg, new THREE.BoxGeometry(0.14, 0.58, 0.14), darkNavyMat).position.y = -0.29;
      root.add(leftLeg);

      const rightLeg = new THREE.Group();
      rightLeg.position.set(0.1, 0.6, 0);
      addPart(rightLeg, new THREE.BoxGeometry(0.14, 0.58, 0.14), darkNavyMat).position.y = -0.29;
      root.add(rightLeg);

      const leftArm = new THREE.Group();
      leftArm.position.set(-0.26, 1.04, 0);
      addPart(leftArm, new THREE.BoxGeometry(0.11, 0.44, 0.11), shirtMat).position.y = -0.2;
      root.add(leftArm);

      const rightArm = new THREE.Group();
      rightArm.position.set(0.26, 1.04, 0);
      addPart(rightArm, new THREE.BoxGeometry(0.11, 0.44, 0.11), shirtMat).position.y = -0.2;
      root.add(rightArm);

      const laneX = ((i % 4) - 1.5) * 0.9;
      const minZ = -28 + (i % 3) * 4;
      const maxZ = 22 - (i % 3) * 3;
      root.position.set(laneX, 0, minZ + ((i * 5) % 24));
      scene.add(root);

      walkers.push({
        root,
        leftLeg,
        rightLeg,
        leftArm,
        rightArm,
        minZ,
        maxZ,
        speed: 1.3 + (i % 4) * 0.25,
        phase: i * 1.1,
      });
    }

    // 10. Sweeping Cinematic Camera Spline (CatmullRomCurve3)
    const camSpline = new THREE.CatmullRomCurve3([
      new THREE.Vector3(14, 19, 48),   // 00 Grand Aerial Entrance
      new THREE.Vector3(18, 13, 24),   // 01 Clock Tower & Admin Dome
      new THREE.Vector3(-16, 12, 8),   // 03 Explorer & Builder Quads
      new THREE.Vector3(18, 13, -10),  // 05 Lake, Library & Achiever Glass Wings
      new THREE.Vector3(-14, 15, -26), // 07 Staff Hall & Sports Track
      new THREE.Vector3(10, 22, -46),  // 09 Sweeping Dusk Campus Finale
    ]);
    const lookSpline = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-4, 2, 24),
      new THREE.Vector3(-3, 2.5, 10),
      new THREE.Vector3(-6, 2, 0),
      new THREE.Vector3(-2, 2.5, -14),
      new THREE.Vector3(0, 2, -28),
      new THREE.Vector3(0, 3, -18),
    ]);

    // Raycasting
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const gradeMap = new Map(SCHOOL_GRADES.map((g) => [g.id, g]));

    const pickGrade = (clientX: number, clientY: number): GradeBuilding | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      const gradeId = hits[0]?.object?.userData?.gradeId as string | undefined;
      return gradeId ? gradeMap.get(gradeId) ?? null : null;
    };

    const isOverUi = (target: EventTarget | null) => {
      const el = target as HTMLElement | null;
      return Boolean(
        el?.closest(
          'button, a, input, select, textarea, [role="dialog"], [role="button"], nav, [aria-label="Campus view controls"]',
        ),
      );
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (isOverUi(e.target)) {
        onHoverRef.current?.(null);
        return;
      }
      const hit = pickGrade(e.clientX, e.clientY);
      onHoverRef.current?.(hit, hit ? { x: e.clientX, y: e.clientY } : undefined);
    };

    const handleClick = (e: MouseEvent) => {
      if (isOverUi(e.target)) return;
      const hit = pickGrade(e.clientX, e.clientY);
      if (hit) onSelectRef.current?.(hit);
    };

    renderer.domElement.addEventListener('pointermove', handlePointerMove, { passive: true });
    renderer.domElement.addEventListener('click', handleClick);

    let targetProgress = 0;
    let currentProgress = 0;
    let rafId = 0;
    let disposed = false;
    let paused = false;
    let fpsWindowStart = performance.now();
    let fpsFrames = 0;
    let lowFpsSeconds = 0;
    let fallbackTriggered = false;

    const currentLookAt = new THREE.Vector3(-4, 2, 24);
    const tmpPos = new THREE.Vector3();
    const tmpLook = new THREE.Vector3();

    const updateTargetScroll = () => {
      const scrollTop = Math.max(
        window.scrollY || 0,
        document.documentElement.scrollTop || 0,
        document.body.scrollTop || 0,
      );
      const maxScroll = Math.max(
        document.documentElement.scrollHeight - window.innerHeight,
        1,
      );
      targetProgress = Math.min(Math.max(scrollTop / maxScroll, 0), 1);
    };

    const handleResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const clock = new THREE.Clock();

    const animate = () => {
      if (disposed || paused) {
        rafId = 0;
        return;
      }
      rafId = window.requestAnimationFrame(animate);

      const now = performance.now();
      fpsFrames += 1;
      const windowElapsed = now - fpsWindowStart;
      if (windowElapsed >= 1000) {
        const currentFps = (fpsFrames * 1000) / windowElapsed;
        if (currentFps < 30) {
          lowFpsSeconds += 1;
          if (lowFpsSeconds >= 3 && !fallbackTriggered) {
            fallbackTriggered = true;
            paused = true;
            onLowPerformance?.();
            return;
          }
        } else {
          lowFpsSeconds = 0;
        }
        fpsFrames = 0;
        fpsWindowStart = now;
      }

      const elapsed = clock.getElapsedTime();
      updateTargetScroll();
      currentProgress += (targetProgress - currentProgress) * 0.1;

      const selected = selectedIdRef.current ? gradeMap.get(selectedIdRef.current) : null;
      if (selected) {
        const pos = getGradeCampusPosition(selected.gradeNumber);
        const dist = 14 + zoomOffsetRef.current * 0.5;
        const angle = (pos.x < 0 ? 0.55 : -0.55) + orbitOffsetRef.current;
        tmpLook.set(pos.x, 2.2, pos.z);
        tmpPos.set(
          pos.x + Math.sin(angle) * dist * 0.72,
          7.8,
          pos.z + Math.cos(angle) * dist * 0.85,
        );
      } else {
        camSpline.getPointAt(currentProgress, tmpPos);
        lookSpline.getPointAt(currentProgress, tmpLook);
        // Apply user zoom & orbit offset around spline point
        const dx = tmpPos.x - tmpLook.x;
        const dz = tmpPos.z - tmpLook.z;
        const cosO = Math.cos(orbitOffsetRef.current);
        const sinO = Math.sin(orbitOffsetRef.current);
        const zoomScale = Math.max(0.55, 1 + zoomOffsetRef.current * 0.04);
        tmpPos.x = tmpLook.x + (dx * cosO - dz * sinO) * zoomScale;
        tmpPos.z = tmpLook.z + (dx * sinO + dz * cosO) * zoomScale;
        tmpPos.y = Math.max(6, tmpPos.y + zoomOffsetRef.current * 0.4);
      }

      currentLookAt.lerp(tmpLook, 0.08);
      camera.position.lerp(tmpPos, 0.08);
      camera.lookAt(currentLookAt);

      // Day / Dusk lighting
      const duskFactor =
        forceDuskRef.current === true
          ? 1
          : forceDuskRef.current === false
          ? 0
          : Math.min(Math.max((currentProgress - 0.8) / 0.16, 0), 1);

      currentSky.copy(daySky).lerp(duskSky, duskFactor);
      if (scene.fog instanceof THREE.Fog) scene.fog.color.copy(currentSky);
      lawnMat.color.copy(dayLawnColor).lerp(duskLawnColor, duskFactor);
      windowMat.color.copy(windowDayColor).lerp(windowDuskColor, duskFactor);
      hemi.intensity = 0.95 - duskFactor * 0.5;
      sun.intensity = 1.25 - duskFactor * 0.8;

      // Clock & Clouds
      minHand.rotation.z = -elapsed * 0.35;
      for (const c of clouds) {
        c.group.position.x = ((c.group.position.x + c.speed * 0.03 + 75) % 150) - 75;
      }

      // Moving Vehicles
      for (const v of vehicles) {
        const pose = sampleRoadLoop(v.offset + elapsed * v.speed);
        v.group.position.set(pose.x, 0, pose.z);
        v.group.rotation.y = pose.rotY;
      }

      // Articulated Walking Students
      for (const w of walkers) {
        const span = w.maxZ - w.minZ;
        const distWalked = (elapsed * w.speed + w.phase) % (span * 2);
        const forward = distWalked <= span;
        const z = forward ? w.minZ + distWalked : w.maxZ - (distWalked - span);
        w.root.position.z = z;
        w.root.rotation.y = forward ? 0 : Math.PI;
        const swing = Math.sin(elapsed * w.speed * 5.2 + w.phase) * 0.55;
        w.leftLeg.rotation.x = swing;
        w.rightLeg.rotation.x = -swing;
        w.leftArm.rotation.x = -swing * 0.75;
        w.rightArm.rotation.x = swing * 0.75;
      }

      for (const item of buildingGroups) {
        const isSel = selectedIdRef.current === item.id;
        const targetY = isSel ? 0.4 + Math.sin(elapsed * 3) * 0.1 : 0;
        item.group.position.y += (targetY - item.group.position.y) * 0.12;
      }

      renderer.render(scene, camera);
    };

    const syncPlayback = () => {
      if (disposed || fallbackTriggered) return;
      const shouldRun = !document.hidden && isActiveRef.current;
      if (!shouldRun) {
        paused = true;
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (paused || !rafId) {
        paused = false;
        fpsFrames = 0;
        fpsWindowStart = performance.now();
        lowFpsSeconds = 0;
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
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', updateTargetScroll);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('click', handleClick);
      document.removeEventListener('visibilitychange', syncPlayback);
      for (const d of disposables) d.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [onWebGLError, onLowPerformance]);

  return <div ref={containerRef} aria-hidden="true" className="fixed inset-0 z-0 pointer-events-auto" />;
}
