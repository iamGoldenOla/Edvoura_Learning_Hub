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
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#060E1C';
    ctx.fillRect(0, 0, 512, 128);
    ctx.fillStyle = bgHex;
    ctx.fillRect(8, 8, 496, 112);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 42px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 256, 48);
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillStyle = '#F8FAFC';
    ctx.fillText(subtitle, 256, 92);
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
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const daySky = new THREE.Color('#D8ECFF');
    const duskSky = new THREE.Color('#0B162C');
    const currentSky = daySky.clone();
    scene.background = currentSky;
    scene.fog = new THREE.Fog(currentSky.getHex(), 45, 130);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 200);
    camera.position.set(8, 15, 42);

    // Lighting & Shadows
    const ambient = new THREE.AmbientLight(0xffffff, 1.1);
    scene.add(ambient);

    const sun = new THREE.DirectionalLight(0xfffbeb, 1.35);
    sun.position.set(28, 42, 26);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 5;
    sun.shadow.camera.far = 120;
    sun.shadow.camera.left = -45;
    sun.shadow.camera.right = 45;
    sun.shadow.camera.top = 45;
    sun.shadow.camera.bottom = -45;
    scene.add(sun);

    // Materials
    const outlineMat = track(new THREE.LineBasicMaterial({ color: 0x060e1c }));
    const creamWallMat = track(new THREE.MeshLambertMaterial({ color: 0xf7f8fc }));
    const stonePlinthMat = track(new THREE.MeshLambertMaterial({ color: 0xcbd5e1 }));
    const darkNavyMat = track(new THREE.MeshLambertMaterial({ color: 0x060e1c }));
    const goldMat = track(new THREE.MeshLambertMaterial({ color: 0xf5c518 }));
    const whiteMat = track(new THREE.MeshLambertMaterial({ color: 0xffffff }));
    const asphaltMat = track(new THREE.MeshLambertMaterial({ color: 0x334155 }));
    const woodMat = track(new THREE.MeshLambertMaterial({ color: 0x92400e }));
    const leafMat1 = track(new THREE.MeshLambertMaterial({ color: 0x16a34a }));
    const leafMat2 = track(new THREE.MeshLambertMaterial({ color: 0x15803d }));

    const windowDayColor = new THREE.Color('#BAE6FD');
    const windowDuskColor = new THREE.Color('#FFD166');
    const windowMat = track(new THREE.MeshBasicMaterial({ color: windowDayColor.clone() }));

    const dayLawnColor = new THREE.Color('#C8EED6');
    const duskLawnColor = new THREE.Color('#132A20');
    const lawnMat = track(new THREE.MeshLambertMaterial({ color: dayLawnColor.clone() }));

    const addPart = (
      parent: THREE.Object3D,
      geometry: THREE.BufferGeometry,
      material: THREE.Material,
      options?: { outline?: boolean; shadow?: boolean; gradeId?: string },
    ) => {
      track(geometry);
      const mesh = new THREE.Mesh(geometry, material);
      if (options?.gradeId) mesh.userData.gradeId = options.gradeId;
      if (options?.shadow !== false) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
      if (options?.outline) {
        const edges = track(new THREE.EdgesGeometry(geometry));
        mesh.add(new THREE.LineSegments(edges, outlineMat));
      }
      parent.add(mesh);
      return mesh;
    };

    // 1. Campus Grounds & Central Quad
    const ground = new THREE.Mesh(track(new THREE.PlaneGeometry(240, 240)), lawnMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    ground.position.set(0, 0, -8);
    scene.add(ground);

    // Perimeter Asphalt Road Loop (x = ±25, z = 30 to z = -44)
    const roadNorth = new THREE.Mesh(track(new THREE.BoxGeometry(56, 0.05, 5.4)), asphaltMat);
    roadNorth.position.set(0, 0.025, 30);
    roadNorth.receiveShadow = true;
    scene.add(roadNorth);

    const roadSouth = new THREE.Mesh(track(new THREE.BoxGeometry(56, 0.05, 5.4)), asphaltMat);
    roadSouth.position.set(0, 0.025, -44);
    roadSouth.receiveShadow = true;
    scene.add(roadSouth);

    const roadWest = new THREE.Mesh(track(new THREE.BoxGeometry(5.4, 0.05, 79.4)), asphaltMat);
    roadWest.position.set(-25.3, 0.025, -7);
    roadWest.receiveShadow = true;
    scene.add(roadWest);

    const roadEast = new THREE.Mesh(track(new THREE.BoxGeometry(5.4, 0.05, 79.4)), asphaltMat);
    roadEast.position.set(25.3, 0.025, -7);
    roadEast.receiveShadow = true;
    scene.add(roadEast);

    // Road Dashed White Lane Markings & Zebra Crosswalk at Main Gate
    for (let x = -22; x <= 22; x += 4) {
      const d1 = new THREE.Mesh(track(new THREE.BoxGeometry(1.8, 0.06, 0.2)), whiteMat);
      d1.position.set(x, 0.03, 30);
      scene.add(d1);
      const d2 = new THREE.Mesh(track(new THREE.BoxGeometry(1.8, 0.06, 0.2)), whiteMat);
      d2.position.set(x, 0.03, -44);
      scene.add(d2);
    }
    for (let z = -40; z <= 26; z += 4) {
      const dw = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, 0.06, 1.8)), whiteMat);
      dw.position.set(-25.3, 0.03, z);
      scene.add(dw);
      const de = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, 0.06, 1.8)), whiteMat);
      de.position.set(25.3, 0.03, z);
      scene.add(de);
    }
    for (let cx = -2.4; cx <= 2.4; cx += 0.9) {
      const stripe = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 0.06, 3.6)), whiteMat);
      stripe.position.set(cx, 0.035, 30);
      scene.add(stripe);
    }

    // Paved Central Campus Walkways & Courtyard
    const walkwayMat = track(new THREE.MeshLambertMaterial({ color: 0xe2e8f0 }));
    const centralAve = new THREE.Mesh(track(new THREE.BoxGeometry(4.4, 0.06, 62)), walkwayMat);
    centralAve.position.set(0, 0.03, -2);
    centralAve.receiveShadow = true;
    scene.add(centralAve);

    for (const zCross of [14, 2, -10, -22, -34]) {
      const cross = new THREE.Mesh(track(new THREE.BoxGeometry(36, 0.06, 2.8)), walkwayMat);
      cross.position.set(0, 0.03, zCross);
      cross.receiveShadow = true;
      scene.add(cross);
    }

    // Central Courtyard Quad Circle & Clock Tower
    const quadCircle = new THREE.Mesh(
      track(new THREE.CylinderGeometry(5.6, 5.6, 0.08, 28)),
      walkwayMat,
    );
    quadCircle.position.set(0, 0.04, 2);
    quadCircle.receiveShadow = true;
    scene.add(quadCircle);

    const clockTower = new THREE.Group();
    clockTower.position.set(0, 0, 2);
    addPart(clockTower, new THREE.BoxGeometry(2.6, 0.5, 2.6), stonePlinthMat, { outline: true }).position.y = 0.25;
    addPart(clockTower, new THREE.BoxGeometry(2.0, 6.8, 2.0), creamWallMat, { outline: true }).position.y = 3.9;
    const spire = addPart(
      clockTower,
      new THREE.ConeGeometry(1.7, 2.2, 4),
      track(new THREE.MeshLambertMaterial({ color: 0x1d4ed8 })),
      { outline: true },
    );
    spire.rotation.y = Math.PI / 4;
    spire.position.y = 8.4;
    const dial = new THREE.Mesh(track(new THREE.CylinderGeometry(0.75, 0.75, 0.16, 20)), whiteMat);
    dial.rotation.x = Math.PI / 2;
    dial.position.set(0, 5.9, 1.02);
    clockTower.add(dial);
    const minHand = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.56, 0.06)), darkNavyMat);
    minHand.position.set(0, 6.1, 1.12);
    clockTower.add(minHand);
    scene.add(clockTower);

    // Park Benches around Central Quad
    for (const bx of [-4.2, 4.2]) {
      const bench = new THREE.Group();
      bench.position.set(bx, 0, 2);
      bench.rotation.y = bx < 0 ? Math.PI / 2 : -Math.PI / 2;
      addPart(bench, new THREE.BoxGeometry(1.6, 0.14, 0.55), woodMat).position.y = 0.42;
      addPart(bench, new THREE.BoxGeometry(1.6, 0.45, 0.12), woodMat).position.set(0, 0.72, -0.22);
      scene.add(bench);
    }

    // 2. Main Entrance Gatehouse & Archway (z = 26.5)
    const gateGroup = new THREE.Group();
    gateGroup.position.set(0, 0, 26.5);
    addPart(gateGroup, new THREE.BoxGeometry(1.2, 4.8, 1.2), stonePlinthMat, { outline: true }).position.set(-4.0, 2.4, 0);
    addPart(gateGroup, new THREE.BoxGeometry(1.2, 4.8, 1.2), stonePlinthMat, { outline: true }).position.set(4.0, 2.4, 0);
    addPart(gateGroup, new THREE.BoxGeometry(9.6, 1.1, 1.3), goldMat, { outline: true }).position.set(0, 5.1, 0);
    const gateSign = new THREE.Mesh(
      track(new THREE.PlaneGeometry(5.6, 0.85)),
      track(new THREE.MeshBasicMaterial({ map: track(makeSignTexture('EDVOURA SCHOOL', 'GRADES 1 – 12 CAMPUS', '#060E1C')) })),
    );
    gateSign.position.set(0, 5.1, 0.68);
    gateGroup.add(gateSign);
    // Security Reception Booth
    addPart(gateGroup, new THREE.BoxGeometry(2.4, 2.2, 2.0), creamWallMat, { outline: true }).position.set(-6.2, 1.1, 0);
    addPart(gateGroup, new THREE.BoxGeometry(2.7, 0.3, 2.3), darkNavyMat).position.set(-6.2, 2.35, 0);
    scene.add(gateGroup);

    // 3. Architectural School Building Factory
    const clickableMeshes: THREE.Object3D[] = [];
    const buildingGroups: Array<{ id: string; grade: GradeBuilding; group: THREE.Group }> = [];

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
      gradeId?: string;
      hasDome?: boolean;
    }) => {
      const g = new THREE.Group();
      g.position.set(opts.x, 0, opts.z);
      g.rotation.y = opts.x < 0 ? 0.12 : opts.x > 0 ? -0.12 : 0;

      const accentMat = track(new THREE.MeshLambertMaterial({ color: opts.accentHex }));

      // Stone Plinth Foundation
      const plinth = addPart(
        g,
        new THREE.BoxGeometry(opts.width + 0.5, 0.4, opts.depth + 0.5),
        stonePlinthMat,
        { outline: true, gradeId: opts.gradeId },
      );
      plinth.position.y = 0.2;

      // Main Cream Academic Hall
      const body = addPart(
        g,
        new THREE.BoxGeometry(opts.width, opts.height, opts.depth),
        creamWallMat,
        { outline: true, gradeId: opts.gradeId },
      );
      body.position.y = 0.4 + opts.height / 2;
      if (opts.gradeId) clickableMeshes.push(body);

      // Lower Architectural Accent Trim Band
      addPart(
        g,
        new THREE.BoxGeometry(opts.width + 0.08, 0.28, opts.depth + 0.08),
        accentMat,
        { outline: false, gradeId: opts.gradeId },
      ).position.y = 0.54;

      // Front Entrance Steps & Covered Portico Canopy + Columns
      addPart(g, new THREE.BoxGeometry(2.3, 0.22, 1.1), stonePlinthMat, { outline: true }).position.set(
        0,
        0.11,
        opts.depth / 2 + 0.55,
      );
      addPart(g, new THREE.BoxGeometry(2.4, 0.25, 1.3), accentMat, { outline: true }).position.set(
        0,
        2.05,
        opts.depth / 2 + 0.65,
      );
      for (const cx of [-0.9, 0.9]) {
        addPart(g, new THREE.CylinderGeometry(0.11, 0.12, 1.75, 8), whiteMat).position.set(
          cx,
          1.1,
          opts.depth / 2 + 1.05,
        );
      }

      // Double Glass Entrance Doors
      addPart(
        g,
        new THREE.BoxGeometry(1.25, 1.55, 0.14),
        accentMat,
        { outline: true, gradeId: opts.gradeId },
      ).position.set(0, 1.15, opts.depth / 2 + 0.06);

      // Recessed Glazed Window Bays (Front & Sides)
      const winGeo = track(new THREE.BoxGeometry(0.75, 0.72, 0.08));
      for (let f = 0; f < opts.floors; f++) {
        for (const wx of [-1.5, -0.55, 0.55, 1.5]) {
          if (f === 0 && Math.abs(wx) < 0.8) continue;
          if (Math.abs(wx) > opts.width / 2 - 0.5) continue;
          const wMesh = new THREE.Mesh(winGeo, windowMat);
          wMesh.position.set(wx, 1.25 + f * 1.25, opts.depth / 2 + 0.04);
          if (opts.gradeId) wMesh.userData.gradeId = opts.gradeId;
          g.add(wMesh);
        }
      }

      // Overhanging Pitched Roof + Fascia
      const roof = addPart(
        g,
        new THREE.ConeGeometry(Math.max(opts.width, opts.depth) * 0.75, 1.6, 4),
        accentMat,
        { outline: true, gradeId: opts.gradeId },
      );
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 0.4 + opts.height + 0.8;
      if (opts.gradeId) clickableMeshes.push(roof);

      // Optional Dome (for Admin / Staff / Library)
      if (opts.hasDome) {
        addPart(
          g,
          new THREE.SphereGeometry(1.4, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
          goldMat,
          { outline: true },
        ).position.y = 0.4 + opts.height + 1.1;
      }

      // Facade Sign Plate (Readable 3D Signage)
      const signTex = track(makeSignTexture(opts.signTitle, opts.signSub, opts.accentHex));
      const signMat = track(new THREE.MeshBasicMaterial({ map: signTex }));
      const signPlate = new THREE.Mesh(track(new THREE.PlaneGeometry(3.2, 0.78)), signMat);
      signPlate.position.set(0, 2.65, opts.depth / 2 + 0.08);
      if (opts.gradeId) signPlate.userData.gradeId = opts.gradeId;
      g.add(signPlate);

      scene.add(g);
      return g;
    };

    // Build All 12 Individual Grade Buildings
    SCHOOL_GRADES.forEach((grade) => {
      const pos = getGradeCampusPosition(grade.gradeNumber);
      const floors = grade.wing === 'Explorer' ? 1 : grade.wing === 'Builder' ? 2 : 3;
      const height = 2.4 + (floors - 1) * 1.2;
      const group = buildSchoolBuilding({
        x: pos.x,
        z: pos.z,
        width: 4.8,
        height,
        depth: 3.9,
        floors,
        accentHex: grade.accentColor,
        signTitle: `GRADE ${grade.gradeNumber}`,
        signSub: grade.gemstoneName.toUpperCase(),
        gradeId: grade.id,
      });
      buildingGroups.push({ id: grade.id, grade, group });
    });

    // Build Shared Campus Facilities (Admin, Library, Science Lab, Math Studio, Exam Hall, Live Classes, Staff Room)
    CAMPUS_FACILITIES.forEach((fac) => {
      if (fac.id === 'main-gate' || fac.id === 'sports-pitch') return;
      buildSchoolBuilding({
        x: fac.position.x,
        z: fac.position.z,
        width: 5.2,
        height: fac.id === 'admin-hall' ? 3.8 : 3.0,
        depth: 4.1,
        floors: fac.id === 'admin-hall' ? 2 : 1,
        accentHex: fac.accentColor,
        signTitle: fac.shortLabel,
        signSub: fac.status === 'planned' ? 'COMING SOON' : 'FACILITY',
        hasDome: fac.id === 'admin-hall' || fac.id === 'staff-lounge',
      });
    });

    // 4. Sports Pitch & Bleachers (0, 0, -34)
    const pitchGroup = new THREE.Group();
    pitchGroup.position.set(0, 0, -34);
    const turf = new THREE.Mesh(
      track(new THREE.BoxGeometry(10.5, 0.08, 6.8)),
      track(new THREE.MeshLambertMaterial({ color: 0x15803d })),
    );
    turf.position.y = 0.04;
    turf.receiveShadow = true;
    pitchGroup.add(turf);
    // White Pitch Lines
    const lineMat = whiteMat;
    const midLine = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.09, 6.4)), lineMat);
    midLine.position.y = 0.045;
    pitchGroup.add(midLine);
    // Stadium Bleachers
    for (let s = 0; s < 3; s++) {
      addPart(pitchGroup, new THREE.BoxGeometry(8.5, 0.45, 0.65), stonePlinthMat, { outline: true }).position.set(
        0,
        0.22 + s * 0.42,
        -4.1 - s * 0.6,
      );
    }
    scene.add(pitchGroup);

    // 5. Lush Layered Trees & Campus Pond
    const pondRim = new THREE.Mesh(
      track(new THREE.CylinderGeometry(4.2, 4.2, 0.06, 24)),
      track(new THREE.MeshLambertMaterial({ color: 0xfde68a })),
    );
    pondRim.position.set(0, 0.03, -10);
    pondRim.scale.set(1.3, 1, 0.8);
    scene.add(pondRim);
    const pondWater = new THREE.Mesh(
      track(new THREE.CylinderGeometry(3.6, 3.6, 0.08, 24)),
      track(new THREE.MeshLambertMaterial({ color: 0x60a5fa })),
    );
    pondWater.position.set(0, 0.045, -10);
    pondWater.scale.set(1.3, 1, 0.8);
    scene.add(pondWater);

    const treeCoords = [
      [-21, 22], [-21, 8], [-21, -6], [-21, -20],
      [21, 22], [21, 8], [21, -6], [21, -20],
      [-5, 22], [5, 22], [-5, -16], [5, -16],
    ];
    for (const [tx, tz] of treeCoords) {
      const tree = new THREE.Group();
      tree.position.set(tx, 0, tz);
      addPart(tree, new THREE.CylinderGeometry(0.18, 0.24, 1.1, 7), woodMat).position.y = 0.55;
      addPart(tree, new THREE.DodecahedronGeometry(0.95, 0), leafMat1, { outline: true }).position.y = 1.65;
      addPart(tree, new THREE.DodecahedronGeometry(0.68, 0), leafMat2, { outline: true }).position.set(0.45, 1.35, 0.25);
      scene.add(tree);
    }

    // 6. Moving Vehicles on the Perimeter Road (2 Yellow School Buses + 2 Parent Cars)
    const vehicles: Array<{ group: THREE.Group; offset: number; speed: number; isBus: boolean }> = [];
    const buildVehicle = (isBus: boolean, colorHex: number) => {
      const v = new THREE.Group();
      const bodyMat = track(new THREE.MeshLambertMaterial({ color: colorHex }));
      if (isBus) {
        addPart(v, new THREE.BoxGeometry(1.5, 1.05, 3.4), bodyMat, { outline: true }).position.y = 0.72;
        addPart(v, new THREE.BoxGeometry(1.42, 0.42, 2.8), windowMat).position.set(0, 0.92, 0.1);
        addPart(v, new THREE.BoxGeometry(0.5, 0.15, 0.4), goldMat).position.set(0, 1.32, 1.1);
      } else {
        addPart(v, new THREE.BoxGeometry(1.3, 0.55, 2.4), bodyMat, { outline: true }).position.y = 0.45;
        addPart(v, new THREE.BoxGeometry(1.15, 0.42, 1.25), windowMat, { outline: true }).position.set(0, 0.92, -0.1);
      }
      for (const [wx, wz] of [[-0.68, 0.85], [0.68, 0.85], [-0.68, -0.85], [0.68, -0.85]]) {
        const wheel = addPart(v, new THREE.CylinderGeometry(0.24, 0.24, 0.18, 10), darkNavyMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(wx, 0.24, wz);
      }
      scene.add(v);
      return v;
    };

    vehicles.push({ group: buildVehicle(true, 0xf5c518), offset: 0.0, speed: 0.032, isBus: true });
    vehicles.push({ group: buildVehicle(true, 0xf5c518), offset: 0.5, speed: 0.032, isBus: true });
    vehicles.push({ group: buildVehicle(false, 0x1d4ed8), offset: 0.25, speed: 0.044, isBus: false });
    vehicles.push({ group: buildVehicle(false, 0xdc2626), offset: 0.75, speed: 0.044, isBus: false });

    const sampleRoadLoop = (t: number): { x: number; z: number; rotY: number } => {
      const p = ((t % 1) + 1) % 1;
      if (p < 0.25) {
        const u = p / 0.25;
        return { x: -25.3 + u * 50.6, z: 30, rotY: Math.PI / 2 };
      }
      if (p < 0.5) {
        const u = (p - 0.25) / 0.25;
        return { x: 25.3, z: 30 - u * 74, rotY: Math.PI };
      }
      if (p < 0.75) {
        const u = (p - 0.5) / 0.25;
        return { x: 25.3 - u * 50.6, z: -44, rotY: -Math.PI / 2 };
      }
      const u = (p - 0.75) / 0.25;
      return { x: -25.3, z: -44 + u * 74, rotY: 0 };
    };

    // 7. Articulated Walking Human Characters (Simulated Ambient Campus Life)
    const skinTones = [0x8d5524, 0xc68642, 0xf1c27d, 0x6b3e26];
    const outfitColors = [0x1d4ed8, 0xdc2626, 0x15803d, 0x7e22ce, 0x0e7490, 0xb45309];
    const walkers: Array<{
      root: THREE.Group;
      leftLeg: THREE.Object3D;
      rightLeg: THREE.Object3D;
      leftArm: THREE.Object3D;
      rightArm: THREE.Object3D;
      x: number;
      minZ: number;
      maxZ: number;
      speed: number;
      phase: number;
    }> = [];

    for (let i = 0; i < 16; i++) {
      const root = new THREE.Group();
      const skinMat = track(new THREE.MeshLambertMaterial({ color: skinTones[i % skinTones.length] }));
      const shirtMat = track(new THREE.MeshLambertMaterial({ color: outfitColors[i % outfitColors.length] }));
      const pantsMat = darkNavyMat;

      // Torso
      addPart(root, new THREE.BoxGeometry(0.38, 0.48, 0.22), shirtMat).position.y = 0.84;
      // Backpack
      addPart(root, new THREE.BoxGeometry(0.28, 0.34, 0.14), goldMat).position.set(0, 0.84, -0.17);
      // Head + Hair
      addPart(root, new THREE.SphereGeometry(0.16, 10, 10), skinMat).position.y = 1.24;
      addPart(root, new THREE.SphereGeometry(0.165, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), darkNavyMat).position.y = 1.27;

      // Articulated Legs
      const leftLeg = new THREE.Group();
      leftLeg.position.set(-0.1, 0.6, 0);
      addPart(leftLeg, new THREE.BoxGeometry(0.14, 0.58, 0.14), pantsMat).position.y = -0.29;
      root.add(leftLeg);

      const rightLeg = new THREE.Group();
      rightLeg.position.set(0.1, 0.6, 0);
      addPart(rightLeg, new THREE.BoxGeometry(0.14, 0.58, 0.14), pantsMat).position.y = -0.29;
      root.add(rightLeg);

      // Articulated Arms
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
        x: laneX,
        minZ,
        maxZ,
        speed: 1.3 + (i % 4) * 0.25,
        phase: i * 1.1,
      });
    }

    // Raycasting for Building Hover & Click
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

    const handlePointerMove = (e: PointerEvent) => {
      const hit = pickGrade(e.clientX, e.clientY);
      onHoverRef.current?.(hit, hit ? { x: e.clientX, y: e.clientY } : undefined);
    };

    const handleClick = (e: MouseEvent) => {
      const hit = pickGrade(e.clientX, e.clientY);
      if (hit) onSelectRef.current?.(hit);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('click', handleClick);

    // Camera Tour, Pause & FPS Fallback
    let targetProgress = 0;
    let currentProgress = 0;
    let rafId = 0;
    let disposed = false;
    let paused = false;
    let fpsWindowStart = performance.now();
    let fpsFrames = 0;
    let lowFpsSeconds = 0;
    let fallbackTriggered = false;

    const currentLookAt = new THREE.Vector3(-4, 2, 16);

    const updateTargetScroll = () => {
      const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      targetProgress = Math.min(Math.max(window.scrollY / maxScroll, 0), 1);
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
      currentProgress += (targetProgress - currentProgress) * 0.08;

      // Smoothly transition camera to selected building entrance OR tour campus along scroll
      const selected = selectedIdRef.current ? gradeMap.get(selectedIdRef.current) : null;
      let desiredLookX = -3.5; // shift campus visually to the right of the floating left sheet
      let desiredLookZ = 20 - currentProgress * 54;
      let dist = Math.max(14, 28 + zoomOffsetRef.current);
      let angle = 0.42 + orbitOffsetRef.current + Math.sin(currentProgress * Math.PI * 1.5) * 0.18;

      if (selected) {
        const pos = getGradeCampusPosition(selected.gradeNumber);
        desiredLookX = pos.x;
        desiredLookZ = pos.z;
        dist = 14;
        angle = pos.x < 0 ? 0.55 + orbitOffsetRef.current : -0.55 + orbitOffsetRef.current;
      }

      currentLookAt.lerp(new THREE.Vector3(desiredLookX, 2.0, desiredLookZ), 0.08);
      camera.position.lerp(
        new THREE.Vector3(
          currentLookAt.x + Math.sin(angle) * dist * 0.72,
          selected ? 7.5 : 13.5 + zoomOffsetRef.current * 0.45,
          currentLookAt.z + Math.cos(angle) * dist * 0.85,
        ),
        0.08,
      );
      camera.lookAt(currentLookAt);

      // Day / Dusk lighting transition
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
      ambient.intensity = 1.1 - duskFactor * 0.55;
      sun.intensity = 1.35 - duskFactor * 0.85;

      // Clock hand animation
      minHand.rotation.z = -elapsed * 0.35;

      // Vehicles driving around perimeter road
      for (const v of vehicles) {
        const pose = sampleRoadLoop(v.offset + elapsed * v.speed);
        v.group.position.set(pose.x, 0, pose.z);
        v.group.rotation.y = pose.rotY;
      }

      // Articulated walking cycles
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

      // Selected building gentle lift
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
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('click', handleClick);
      document.removeEventListener('visibilitychange', syncPlayback);
      for (const d of disposables) d.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [onWebGLError, onLowPerformance]);

  return <div ref={containerRef} aria-hidden="true" className="fixed inset-0 z-0 pointer-events-none" />;
}
