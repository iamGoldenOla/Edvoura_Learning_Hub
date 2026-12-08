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
  allowAutoFallback?: boolean;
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
  allowAutoFallback = true,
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
  const allowAutoFallbackRef = useRef<boolean>(allowAutoFallback);
  const syncPlaybackRef = useRef<(() => void) | null>(null);
  const onSelectRef = useRef(onSelectGrade);
  const onHoverRef = useRef(onHoverGrade);

  useEffect(() => {
    allowAutoFallbackRef.current = allowAutoFallback;
  }, [allowAutoFallback]);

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
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = false;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const daySky = new THREE.Color('#BFE0FA');
    const duskSky = new THREE.Color('#091326');
    const currentSky = daySky.clone();
    scene.background = currentSky;
    scene.fog = new THREE.Fog(currentSky.getHex(), 65, 195);

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.2, 280);
    camera.position.set(16, 20, 48);

    // Three-point Architectural Lighting
    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x86efac, 1.0);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfffbeb, 1.3);
    sun.position.set(38, 52, 32);
    scene.add(sun);
    const fillLight = new THREE.DirectionalLight(0xbfdbfe, 0.45);
    fillLight.position.set(-32, 20, -28);
    scene.add(fillLight);

    // Architectural Materials Palette (Limestone, Concrete, Terracotta, Green Roof, Glass)
    const outlineMat = track(new THREE.LineBasicMaterial({ color: 0x0f172a }));
    const concreteWhiteMat = track(new THREE.MeshLambertMaterial({ color: 0xf8fafc }));
    const warmStoneMat = track(new THREE.MeshLambertMaterial({ color: 0xf1f5f9 }));
    const terracottaMat = track(new THREE.MeshLambertMaterial({ color: 0xd97757 }));
    const warmTimberMat = track(new THREE.MeshLambertMaterial({ color: 0xd99b52 }));
    const darkNavyMat = track(new THREE.MeshLambertMaterial({ color: 0x0f172a }));
    const goldMat = track(new THREE.MeshPhongMaterial({ color: 0xf5c518, shininess: 65 }));
    const whiteMat = track(new THREE.MeshLambertMaterial({ color: 0xffffff }));
    const asphaltMat = track(new THREE.MeshLambertMaterial({ color: 0x334155 }));
    const woodMat = track(new THREE.MeshLambertMaterial({ color: 0x92400e }));
    const greenRoofMat = track(new THREE.MeshLambertMaterial({ color: 0x4ade80 }));
    const leafMat1 = track(new THREE.MeshLambertMaterial({ color: 0x16a34a }));
    const leafMat2 = track(new THREE.MeshLambertMaterial({ color: 0x15803d }));
    const hillMat = track(new THREE.MeshLambertMaterial({ color: 0x86efac }));
    const shadowDiscMat = track(
      new THREE.MeshBasicMaterial({ color: 0x060e1c, transparent: true, opacity: 0.14 }),
    );
    const poolWaterMat = track(
      new THREE.MeshPhongMaterial({ color: 0x06b6d4, shininess: 120, specular: 0xffffff }),
    );
    const glassDayColor = new THREE.Color('#7DD3FC');
    const glassDuskColor = new THREE.Color('#FFD166');
    const glassCurtainMat = track(
      new THREE.MeshPhongMaterial({
        color: glassDayColor.clone(),
        emissive: 0x0284c7,
        emissiveIntensity: 0.16,
        shininess: 100,
        specular: 0xffffff,
      }),
    );

    const dayLawnColor = new THREE.Color('#B7E7C7');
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

    // 1. Vast Rolling Biophilic Terrain & Perimeter Hills
    const ground = new THREE.Mesh(track(new THREE.PlaneGeometry(520, 520)), lawnMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, 0, -10);
    scene.add(ground);

    for (let i = 0; i < 24; i++) {
      const angle = (i / 24) * Math.PI * 2;
      const dist = 135 + (i % 3) * 28;
      const hx = Math.cos(angle) * dist;
      const hz = Math.sin(angle) * dist - 10;
      // Keep the front approach boulevard valley clear so hills never clip roads or gates
      if (Math.abs(hx) < 34 && hz > 10) continue;
      const hill = new THREE.Mesh(
        track(new THREE.SphereGeometry(16 + (i % 4) * 5, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2)),
        hillMat,
      );
      hill.scale.set(1.5, 0.36, 1.3);
      hill.position.set(hx, -0.4, hz);
      scene.add(hill);
    }

    // 2. Perimeter Asphalt Boulevard + Roundabout Drop-off
    const roadNorth = new THREE.Mesh(track(new THREE.BoxGeometry(60, 0.05, 5.4)), asphaltMat);
    roadNorth.position.set(0, 0.025, 31);
    scene.add(roadNorth);

    const roadSouth = new THREE.Mesh(track(new THREE.BoxGeometry(60, 0.05, 5.4)), asphaltMat);
    roadSouth.position.set(0, 0.025, -45);
    scene.add(roadSouth);

    const roadWest = new THREE.Mesh(track(new THREE.BoxGeometry(5.4, 0.05, 81.4)), asphaltMat);
    roadWest.position.set(-27.3, 0.025, -7);
    scene.add(roadWest);

    const roadEast = new THREE.Mesh(track(new THREE.BoxGeometry(5.4, 0.05, 81.4)), asphaltMat);
    roadEast.position.set(27.3, 0.025, -7);
    scene.add(roadEast);

    const roundabout = new THREE.Mesh(track(new THREE.CylinderGeometry(5.5, 5.5, 0.06, 28)), asphaltMat);
    roundabout.position.set(0, 0.03, 35.5);
    scene.add(roundabout);
    const roundaboutIsland = new THREE.Mesh(track(new THREE.CylinderGeometry(2.5, 2.5, 0.25, 24)), greenRoofMat);
    roundaboutIsland.position.set(0, 0.12, 35.5);
    scene.add(roundaboutIsland);

    // Approach boulevard extending seamlessly past the viewport edge
    const roadApproach = new THREE.Mesh(track(new THREE.BoxGeometry(6.2, 0.05, 80)), asphaltMat);
    roadApproach.position.set(0, 0.025, 76);
    scene.add(roadApproach);
    for (let az = 43; az <= 112; az += 4.5) {
      const dash = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 0.06, 2.1)), whiteMat);
      dash.position.set(0, 0.032, az);
      scene.add(dash);
    }

    for (let x = -23; x <= 23; x += 4) {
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

    // 3. Courtyard Plaza, Flowing Concrete Ribbon Decks & Lake Bridge
    const walkwayMat = track(new THREE.MeshLambertMaterial({ color: 0xe2e8f0 }));
    const centralSpine = new THREE.Mesh(track(new THREE.BoxGeometry(5.2, 0.06, 62)), walkwayMat);
    centralSpine.position.set(0, 0.03, -2);
    scene.add(centralSpine);

    for (const zCross of [14, 2, -10, -22, -34]) {
      const cross = new THREE.Mesh(track(new THREE.BoxGeometry(40, 0.06, 3.0)), walkwayMat);
      cross.position.set(0, 0.03, zCross);
      scene.add(cross);
    }

    // Stepped Courtyard Amphitheatre + Colorful Study Rugs (Image 2 Inspiration)
    const plazaDisk = new THREE.Mesh(track(new THREE.CylinderGeometry(6.4, 6.8, 0.12, 32)), concreteWhiteMat);
    plazaDisk.position.set(0, 0.06, 2);
    scene.add(plazaDisk);

    for (const [rx, rz, col] of [[-2.4, 1.4, 0xfb7185], [2.4, 1.4, 0x38bdf8], [0, -1.6, 0xfbbf24]] as Array<[number, number, number]>) {
      const pod = new THREE.Mesh(
        track(new THREE.CylinderGeometry(1.15, 1.15, 0.06, 20)),
        track(new THREE.MeshLambertMaterial({ color: col })),
      );
      pod.position.set(rx, 0.15, 2 + rz);
      scene.add(pod);
    }

    // Grand Architectural Entrance Arch
    const gateGroup = new THREE.Group();
    gateGroup.position.set(0, 0, 27);
    addPart(gateGroup, new THREE.BoxGeometry(1.1, 4.8, 1.1), concreteWhiteMat, { outline: true }).position.set(-4.4, 2.4, 0);
    addPart(gateGroup, new THREE.BoxGeometry(1.1, 4.8, 1.1), concreteWhiteMat, { outline: true }).position.set(4.4, 2.4, 0);
    addPart(gateGroup, new THREE.BoxGeometry(10.4, 1.1, 1.3), goldMat, { outline: true }).position.set(0, 5.2, 0);
    const gateSign = new THREE.Mesh(
      track(new THREE.PlaneGeometry(5.6, 0.85)),
      track(new THREE.MeshBasicMaterial({ map: track(makeSignTexture('EDVOURA SCHOOL', 'GRADES 1 – 12 CAMPUS', '#060E1C')) })),
    );
    gateSign.position.set(0, 5.2, 0.68);
    gateGroup.add(gateSign);
    scene.add(gateGroup);

    // Lake + Curved Wooden Bridge (0, 0, -10)
    const pondRim = new THREE.Mesh(
      track(new THREE.CylinderGeometry(5.2, 5.2, 0.06, 28)),
      track(new THREE.MeshLambertMaterial({ color: 0xfde68a })),
    );
    pondRim.position.set(0, 0.03, -10);
    pondRim.scale.set(1.35, 1, 0.85);
    scene.add(pondRim);
    const pondWater = new THREE.Mesh(track(new THREE.CylinderGeometry(4.5, 4.5, 0.08, 28)), poolWaterMat);
    pondWater.position.set(0, 0.045, -10);
    pondWater.scale.set(1.35, 1, 0.85);
    scene.add(pondWater);
    addPart(scene, new THREE.BoxGeometry(2.2, 0.22, 7.6), woodMat, { outline: true }).position.set(0, 0.28, -10);

    // 4. Three Signature Architectural Typologies (Matched to the 3 Reference Photos)
    const clickableMeshes: THREE.Object3D[] = [];
    const buildingGroups: Array<{ id: string; grade: GradeBuilding; group: THREE.Group }> = [];

    // Helper: Explorer Village (Image 2: Sweeping White Ribbon + Green Roof + Warm Timber & Glass Courtyard)
    const buildExplorerPavilion = (grade: GradeBuilding, x: number, z: number) => {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      g.rotation.y = 0.14;
      const accentMat = track(new THREE.MeshLambertMaterial({ color: grade.accentColor }));

      const shadow = new THREE.Mesh(track(new THREE.PlaneGeometry(6.6, 5.4)), shadowDiscMat);
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.set(0.3, 0.02, 0.3);
      g.add(shadow);

      // Curved white base + glass interior core
      const core = addPart(g, new THREE.BoxGeometry(5.0, 2.3, 3.8), glassCurtainMat, { gradeId: grade.id });
      core.position.y = 1.25;
      clickableMeshes.push(core);

      // Crisp white cantilevered fascia slab + rounded wing corners
      const roofSlab = addPart(g, new THREE.BoxGeometry(5.6, 0.35, 4.4), concreteWhiteMat, {
        outline: true,
        gradeId: grade.id,
      });
      roofSlab.position.y = 2.55;
      clickableMeshes.push(roofSlab);

      // Living Green Roof Terrace on Top
      addPart(g, new THREE.BoxGeometry(4.6, 0.14, 3.4), greenRoofMat).position.y = 2.76;

      // Grade accent ribbon trim & warm timber mullions
      addPart(g, new THREE.BoxGeometry(5.7, 0.16, 4.5), accentMat).position.y = 2.35;
      for (const mx of [-2.0, -0.7, 0.7, 2.0]) {
        addPart(g, new THREE.BoxGeometry(0.16, 2.2, 0.16), warmTimberMat).position.set(mx, 1.2, 1.92);
      }

      // Sign plate
      const signTex = track(makeSignTexture(`GRADE ${grade.gradeNumber}`, grade.gemstoneName.toUpperCase(), grade.accentColor));
      const sign = new THREE.Mesh(track(new THREE.PlaneGeometry(3.1, 0.75)), track(new THREE.MeshBasicMaterial({ map: signTex })));
      sign.position.set(0, 3.15, 1.85);
      sign.userData.gradeId = grade.id;
      g.add(sign);

      scene.add(g);
      return g;
    };

    // Helper: Builder Hall (Image 1: Twin Corner Towers + Warm Terracotta Center + Arched Glass + Cantilevered Balconies)
    const buildBuilderHall = (grade: GradeBuilding, x: number, z: number) => {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      g.rotation.y = 0.12;
      const accentMat = track(new THREE.MeshLambertMaterial({ color: grade.accentColor }));

      const shadow = new THREE.Mesh(track(new THREE.PlaneGeometry(6.8, 5.6)), shadowDiscMat);
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.set(0.3, 0.02, 0.3);
      g.add(shadow);

      // Central Warm Terracotta & Glass Bay
      const center = addPart(g, new THREE.BoxGeometry(3.6, 3.8, 3.6), terracottaMat, {
        outline: true,
        gradeId: grade.id,
      });
      center.position.y = 1.9;
      clickableMeshes.push(center);

      // Vertical Arched Glass Curtain Windows
      for (const wx of [-0.9, 0, 0.9]) {
        const win = addPart(g, new THREE.BoxGeometry(0.62, 2.9, 0.14), glassCurtainMat, { gradeId: grade.id });
        win.position.set(wx, 1.95, 1.82);
        clickableMeshes.push(win);
      }

      // 3 Cantilevered White Balcony Walkways across facade (Image 1 signature!)
      for (const by of [1.15, 2.15, 3.15]) {
        addPart(g, new THREE.BoxGeometry(3.9, 0.16, 0.65), concreteWhiteMat, { outline: true }).position.set(
          0,
          by,
          2.02,
        );
      }

      // Twin Flanking White Limestone Corner Towers
      for (const tx of [-2.25, 2.25]) {
        const tower = addPart(g, new THREE.BoxGeometry(1.15, 4.4, 3.8), concreteWhiteMat, {
          outline: true,
          gradeId: grade.id,
        });
        tower.position.set(tx, 2.2, 0);
        clickableMeshes.push(tower);
        addPart(g, new THREE.BoxGeometry(1.22, 0.25, 3.88), accentMat).position.set(tx, 4.48, 0);
      }

      const signTex = track(makeSignTexture(`GRADE ${grade.gradeNumber}`, grade.gemstoneName.toUpperCase(), grade.accentColor));
      const sign = new THREE.Mesh(track(new THREE.PlaneGeometry(3.2, 0.78)), track(new THREE.MeshBasicMaterial({ map: signTex })));
      sign.position.set(0, 4.3, 1.92);
      sign.userData.gradeId = grade.id;
      g.add(sign);

      scene.add(g);
      return g;
    };

    // Helper: Achiever Academy (Image 3: Elevated Piloti Cantilever + Terraced Green Roofs + Sleek Curtain Glass)
    const buildAchieverTower = (grade: GradeBuilding, x: number, z: number) => {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      g.rotation.y = -0.14;
      const accentMat = track(new THREE.MeshLambertMaterial({ color: grade.accentColor }));

      const shadow = new THREE.Mesh(track(new THREE.PlaneGeometry(7.0, 5.8)), shadowDiscMat);
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.set(0.35, 0.02, 0.35);
      g.add(shadow);

      // Ground Atrium Core + Concrete Piloti Columns
      const groundCore = addPart(g, new THREE.BoxGeometry(4.4, 1.8, 3.4), glassCurtainMat, { gradeId: grade.id });
      groundCore.position.y = 0.9;
      clickableMeshes.push(groundCore);
      for (const [px, pz] of [[-2.3, 1.8], [2.3, 1.8], [-2.3, -1.8], [2.3, -1.8]]) {
        addPart(g, new THREE.CylinderGeometry(0.14, 0.14, 2.1, 8), concreteWhiteMat).position.set(px, 1.05, pz);
      }

      // Cantilevered Mid & Upper Studio Tiers (Offset architectural volumes!)
      const tier2 = addPart(g, new THREE.BoxGeometry(5.4, 1.6, 4.0), warmStoneMat, {
        outline: true,
        gradeId: grade.id,
      });
      tier2.position.set(0.25, 2.75, 0);
      clickableMeshes.push(tier2);
      addPart(g, new THREE.BoxGeometry(4.8, 1.05, 4.08), glassCurtainMat, { gradeId: grade.id }).position.set(0.25, 2.75, 0);

      const tier3 = addPart(g, new THREE.BoxGeometry(4.8, 1.5, 3.8), concreteWhiteMat, {
        outline: true,
        gradeId: grade.id,
      });
      tier3.position.set(-0.2, 4.35, 0);
      clickableMeshes.push(tier3);
      addPart(g, new THREE.BoxGeometry(4.2, 0.95, 3.88), glassCurtainMat, { gradeId: grade.id }).position.set(-0.2, 4.35, 0);

      // Terraced Green Roof Planters + Accent Fascia + Solar Panel Array
      addPart(g, new THREE.BoxGeometry(5.0, 0.22, 4.0), accentMat).position.set(-0.2, 5.18, 0);
      addPart(g, new THREE.BoxGeometry(4.2, 0.14, 3.2), greenRoofMat).position.set(-0.2, 5.32, 0);
      const solar = addPart(
        g,
        new THREE.BoxGeometry(2.0, 0.08, 1.1),
        track(new THREE.MeshPhongMaterial({ color: 0x1e3a8a, shininess: 90 })),
      );
      solar.rotation.x = 0.3;
      solar.position.set(0.8, 5.55, -0.4);

      const signTex = track(makeSignTexture(`GRADE ${grade.gradeNumber}`, grade.gemstoneName.toUpperCase(), grade.accentColor));
      const sign = new THREE.Mesh(track(new THREE.PlaneGeometry(3.2, 0.78)), track(new THREE.MeshBasicMaterial({ map: signTex })));
      sign.position.set(0, 3.6, 2.15);
      sign.userData.gradeId = grade.id;
      g.add(sign);

      scene.add(g);
      return g;
    };

    // Instantiate All 12 Grades with Distinct Wing Architecture
    SCHOOL_GRADES.forEach((grade) => {
      const pos = getGradeCampusPosition(grade.gradeNumber);
      let group: THREE.Group;
      if (grade.wing === 'Explorer') {
        group = buildExplorerPavilion(grade, pos.x, pos.z);
      } else if (grade.wing === 'Builder') {
        group = buildBuilderHall(grade, pos.x, pos.z);
      } else {
        group = buildAchieverTower(grade, pos.x, pos.z);
      }
      buildingGroups.push({ id: grade.id, grade, group });
    });

    // 5. Signature Shared Facilities (Oculus Admin Pavilion, Curved Terracotta Library, Science Dome, etc.)
    // Floating Square Sky-Oculus Admin Hall (Image 3 top-center building!) at (0, 0, 16)
    const oculusAdmin = new THREE.Group();
    oculusAdmin.position.set(0, 0, 16);
    for (const [px, pz] of [[-2.6, 2.2], [2.6, 2.2], [-2.6, -2.2], [2.6, -2.2]]) {
      addPart(oculusAdmin, new THREE.CylinderGeometry(0.18, 0.22, 2.4, 8), concreteWhiteMat).position.set(px, 1.2, pz);
    }
    addPart(oculusAdmin, new THREE.BoxGeometry(4.2, 2.1, 3.4), warmTimberMat, { outline: true }).position.y = 1.25;
    addPart(oculusAdmin, new THREE.BoxGeometry(6.4, 1.4, 5.4), concreteWhiteMat, { outline: true }).position.y = 3.2;
    addPart(oculusAdmin, new THREE.CylinderGeometry(1.3, 1.3, 1.44, 20), darkNavyMat).position.y = 3.2; // Oculus opening
    const adminSign = new THREE.Mesh(
      track(new THREE.PlaneGeometry(3.4, 0.78)),
      track(new THREE.MeshBasicMaterial({ map: track(makeSignTexture('ADMIN HALL', 'SCHOOL PORTAL', '#0F172A')) })),
    );
    adminSign.position.set(0, 3.2, 2.74);
    oculusAdmin.add(adminSign);
    scene.add(oculusAdmin);

    // Sculptural Curved Terracotta Library & Arts Auditorium (Image 3 middle red building!) at (-16, 0, -22)
    const curvedLib = new THREE.Group();
    curvedLib.position.set(-16, 0, -22);
    addPart(curvedLib, new THREE.CylinderGeometry(3.2, 3.2, 3.4, 24), terracottaMat, { outline: true }).position.y = 1.7;
    addPart(curvedLib, new THREE.CylinderGeometry(3.4, 3.4, 0.3, 24), concreteWhiteMat, { outline: true }).position.y = 3.45;
    const libSign = new THREE.Mesh(
      track(new THREE.PlaneGeometry(3.0, 0.74)),
      track(new THREE.MeshBasicMaterial({ map: track(makeSignTexture('LIBRARY', 'READING & ARTS', '#7E22CE')) })),
    );
    libSign.position.set(0, 2.2, 3.25);
    curvedLib.add(libSign);
    scene.add(curvedLib);

    // Remaining Operational / Planned Facilities
    CAMPUS_FACILITIES.forEach((fac) => {
      if (['main-gate', 'sports-pitch', 'admin-hall', 'library-centre'].includes(fac.id)) return;
      const g = new THREE.Group();
      g.position.set(fac.position.x, 0, fac.position.z);
      const accMat = track(new THREE.MeshLambertMaterial({ color: fac.accentColor }));
      addPart(g, new THREE.BoxGeometry(5.0, 2.8, 3.8), concreteWhiteMat, { outline: true }).position.y = 1.4;
      addPart(g, new THREE.BoxGeometry(4.4, 1.8, 3.86), glassCurtainMat).position.y = 1.4;
      addPart(g, new THREE.BoxGeometry(5.3, 0.28, 4.1), accMat, { outline: true }).position.y = 2.95;
      addPart(g, new THREE.BoxGeometry(4.4, 0.14, 3.2), greenRoofMat).position.y = 3.12;
      if (fac.id === 'science-lab' || fac.id === 'staff-lounge') {
        addPart(g, new THREE.SphereGeometry(1.3, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), goldMat).position.y = 3.1;
      }
      const sign = new THREE.Mesh(
        track(new THREE.PlaneGeometry(3.1, 0.74)),
        track(
          new THREE.MeshBasicMaterial({
            map: track(makeSignTexture(fac.shortLabel, fac.status === 'planned' ? 'COMING SOON' : 'FACILITY', fac.accentColor)),
          }),
        ),
      );
      sign.position.set(0, 2.3, 1.98);
      g.add(sign);
      scene.add(g);
    });

    // 6. Sunken Red Athletics Track + Basketball Court + Swimming Pool + Green Pitch (Image 3 bottom!) at (0, 0, -34)
    const athletics = new THREE.Group();
    athletics.position.set(0, 0, -34);
    const trackRedMat = track(new THREE.MeshLambertMaterial({ color: 0xdc4a38 }));
    const trackSurface = new THREE.Mesh(track(new THREE.CylinderGeometry(7.6, 7.6, 0.06, 36)), trackRedMat);
    trackSurface.scale.set(1.45, 1, 0.76);
    trackSurface.position.y = 0.03;
    athletics.add(trackSurface);

    // Basketball Court inside track
    const bball = new THREE.Mesh(
      track(new THREE.BoxGeometry(5.2, 0.08, 3.4)),
      track(new THREE.MeshLambertMaterial({ color: 0xf97316 })),
    );
    bball.position.set(-2.6, 0.045, 0);
    athletics.add(bball);

    // Turf Soccer Field
    const pitch = new THREE.Mesh(
      track(new THREE.BoxGeometry(5.4, 0.08, 3.6)),
      track(new THREE.MeshLambertMaterial({ color: 0x16a34a })),
    );
    pitch.position.set(3.2, 0.045, 0);
    athletics.add(pitch);

    // Sparkling Swimming Pool beside track
    const poolFrame = new THREE.Mesh(track(new THREE.BoxGeometry(4.2, 0.1, 2.8)), concreteWhiteMat);
    poolFrame.position.set(0, 0.05, 4.2);
    athletics.add(poolFrame);
    const poolWater = new THREE.Mesh(track(new THREE.BoxGeometry(3.6, 0.12, 2.2)), poolWaterMat);
    poolWater.position.set(0, 0.06, 4.2);
    athletics.add(poolWater);

    // Stadium Floodlight Masts
    const floodMat = track(new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    for (const [fx, fz] of [[-8.5, -5.0], [8.5, -5.0], [-8.5, 5.0], [8.5, 5.0]]) {
      addPart(athletics, new THREE.CylinderGeometry(0.1, 0.14, 5.5, 6), darkNavyMat).position.set(fx, 2.75, fz);
      addPart(athletics, new THREE.BoxGeometry(1.2, 0.45, 0.25), floodMat).position.set(fx, 5.6, fz);
    }
    scene.add(athletics);

    // 7. Woodland Trees & Drifting Sky Clouds
    const treeCoords = [
      [-21, 22], [-21, 8], [-21, -6], [-21, -20],
      [21, 22], [21, 8], [21, -6], [21, -20],
      [-5, 22], [5, 22], [-5, -16], [5, -16],
      [-35, 20], [35, 14], [-35, -14], [35, -18],
      [-42, -32], [42, -32], [-42, 4], [42, 4],
    ];
    for (const [tx, tz] of treeCoords) {
      const tree = new THREE.Group();
      tree.position.set(tx, 0, tz);
      addPart(tree, new THREE.CylinderGeometry(0.18, 0.24, 1.1, 7), woodMat).position.y = 0.55;
      addPart(tree, new THREE.DodecahedronGeometry(1.0, 0), leafMat1).position.y = 1.7;
      addPart(tree, new THREE.DodecahedronGeometry(0.7, 0), leafMat2).position.set(0.45, 1.4, 0.25);
      scene.add(tree);
    }

    const clouds: Array<{ group: THREE.Group; speed: number }> = [];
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
      clouds.push({ group: cg, speed: 1.2 + (c % 3) * 0.5 });
    }

    // 8. Moving School Buses & Parent Cars on Perimeter Boulevard
    const vehicles: Array<{ group: THREE.Group; offset: number; speed: number }> = [];
    const buildVehicle = (isBus: boolean, colorHex: number) => {
      const v = new THREE.Group();
      const bodyMat = track(new THREE.MeshLambertMaterial({ color: colorHex }));
      if (isBus) {
        addPart(v, new THREE.BoxGeometry(1.5, 1.05, 3.4), bodyMat, { outline: true }).position.y = 0.72;
        addPart(v, new THREE.BoxGeometry(1.42, 0.42, 2.8), glassCurtainMat).position.set(0, 0.92, 0.1);
        addPart(v, new THREE.BoxGeometry(0.5, 0.15, 0.4), goldMat).position.set(0, 1.32, 1.1);
      } else {
        addPart(v, new THREE.BoxGeometry(1.3, 0.55, 2.4), bodyMat, { outline: true }).position.y = 0.45;
        addPart(v, new THREE.BoxGeometry(1.15, 0.42, 1.25), glassCurtainMat).position.set(0, 0.92, -0.1);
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
      if (p < 0.25) return { x: -27.3 + (p / 0.25) * 54.6, z: 31, rotY: Math.PI / 2 };
      if (p < 0.5) return { x: 27.3, z: 31 - ((p - 0.25) / 0.25) * 76, rotY: Math.PI };
      if (p < 0.75) return { x: 27.3 - ((p - 0.5) / 0.25) * 54.6, z: -45, rotY: -Math.PI / 2 };
      return { x: -27.3, z: -45 + ((p - 0.75) / 0.25) * 76, rotY: 0 };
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

    for (let i = 0; i < 18; i++) {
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

      const laneX = ((i % 4) - 1.5) * 1.0;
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

    // 10. Sweeping Architectural Camera Spline (kept right of the left sheet rail)
    const camSpline = new THREE.CatmullRomCurve3([
      new THREE.Vector3(16, 18, 48),   // 00 Aerial Entrance & Roundabout
      new THREE.Vector3(18, 12, 24),   // 01 Oculus Admin & Builder Arched Halls
      new THREE.Vector3(14, 11, 6),    // 03 Sunken Courtyard & Explorer Green-Roof Wings
      new THREE.Vector3(18, 11.5, -14),// 05 Lake Bridge, Curved Library & Achiever Glass Towers
      new THREE.Vector3(15, 13, -34),  // 07 Athletics Track, Basketball Court & Pool
      new THREE.Vector3(12, 19, -52),  // 09 Dusk Campus Panorama
    ]);
    const lookSpline = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2, 2, 24),
      new THREE.Vector3(-2, 2.5, 10),
      new THREE.Vector3(-4, 2.2, -4),
      new THREE.Vector3(-2, 2.4, -18),
      new THREE.Vector3(-1, 1.8, -32),
      new THREE.Vector3(0, 2.5, -22),
    ]);

    // Raycasting bound ONLY to renderer.domElement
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

    let lastHoverMs = 0;
    const handlePointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverMs < 48) return;
      lastHoverMs = now;
      const hit = pickGrade(e.clientX, e.clientY);
      onHoverRef.current?.(hit, hit ? { x: e.clientX, y: e.clientY } : undefined);
    };

    const handleClick = (e: MouseEvent) => {
      const hit = pickGrade(e.clientX, e.clientY);
      if (hit) onSelectRef.current?.(hit);
    };

    renderer.domElement.addEventListener('pointermove', handlePointerMove, { passive: true });
    renderer.domElement.addEventListener('click', handleClick);

    let targetProgress = 0;
    let currentProgress = 0;
    let rafId = 0;
    let paceTimerId = 0;
    let disposed = false;
    let paused = false;
    let fpsWindowStart = performance.now();
    let fpsFrames = 0;
    let lowFpsSeconds = 0;
    let fallbackTriggered = false;

    const currentLookAt = new THREE.Vector3(-3, 2, 22);
    const tmpPos = new THREE.Vector3();
    const tmpLook = new THREE.Vector3();

    let cachedMaxScroll = 1;
    const refreshMaxScroll = () => {
      cachedMaxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
    };

    const updateTargetScroll = () => {
      const scrollTop = Math.max(
        window.scrollY || 0,
        document.documentElement.scrollTop || 0,
        document.body.scrollTop || 0,
      );
      targetProgress = Math.min(Math.max(scrollTop / cachedMaxScroll, 0), 1);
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

    const animate = () => {
      if (disposed || paused) {
        rafId = 0;
        return;
      }
      const frameStart = performance.now();

      const dt = Math.min(clock.getDelta(), 0.25);
      elapsed += dt;

      const now = performance.now();
      fpsFrames += 1;
      const windowElapsed = now - fpsWindowStart;
      if (windowElapsed >= 1000) {
        const currentFps = (fpsFrames * 1000) / windowElapsed;
        if (currentFps < 30 && allowAutoFallbackRef.current) {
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

      const damp = 1 - Math.exp(-8 * dt);
      currentProgress += (targetProgress - currentProgress) * damp;

      const selected = selectedIdRef.current ? gradeMap.get(selectedIdRef.current) : null;
      if (selected) {
        const pos = getGradeCampusPosition(selected.gradeNumber);
        const dist = 14 + zoomOffsetRef.current * 0.5;
        const angle = (pos.x < 0 ? 0.55 : -0.55) + orbitOffsetRef.current;
        tmpLook.set(pos.x, 2.2, pos.z);
        tmpPos.set(
          pos.x + Math.sin(angle) * dist * 0.72,
          8.0,
          pos.z + Math.cos(angle) * dist * 0.85,
        );
      } else {
        camSpline.getPointAt(currentProgress, tmpPos);
        lookSpline.getPointAt(currentProgress, tmpLook);
        const dx = tmpPos.x - tmpLook.x;
        const dz = tmpPos.z - tmpLook.z;
        const cosO = Math.cos(orbitOffsetRef.current);
        const sinO = Math.sin(orbitOffsetRef.current);
        const zoomScale = Math.max(0.55, 1 + zoomOffsetRef.current * 0.04);
        tmpPos.x = tmpLook.x + (dx * cosO - dz * sinO) * zoomScale;
        tmpPos.z = tmpLook.z + (dx * sinO + dz * cosO) * zoomScale;
        tmpPos.y = Math.max(6, tmpPos.y + zoomOffsetRef.current * 0.4);
      }

      currentLookAt.lerp(tmpLook, damp);
      camera.position.lerp(tmpPos, damp);
      camera.lookAt(currentLookAt);

      const duskFactor =
        forceDuskRef.current === true
          ? 1
          : forceDuskRef.current === false
          ? 0
          : Math.min(Math.max((currentProgress - 0.8) / 0.16, 0), 1);

      currentSky.copy(daySky).lerp(duskSky, duskFactor);
      if (scene.fog instanceof THREE.Fog) scene.fog.color.copy(currentSky);
      lawnMat.color.copy(dayLawnColor).lerp(duskLawnColor, duskFactor);
      glassCurtainMat.color.copy(glassDayColor).lerp(glassDuskColor, duskFactor);
      glassCurtainMat.emissive.setHex(duskFactor > 0.5 ? 0xf59e0b : 0x0284c7);
      glassCurtainMat.emissiveIntensity = 0.16 + duskFactor * 0.35;
      hemi.intensity = 1.0 - duskFactor * 0.52;
      sun.intensity = 1.3 - duskFactor * 0.8;

      for (const c of clouds) {
        c.group.position.x = ((c.group.position.x + c.speed * 0.03 + 75) % 150) - 75;
      }

      for (const v of vehicles) {
        const pose = sampleRoadLoop(v.offset + elapsed * v.speed);
        v.group.position.set(pose.x, 0, pose.z);
        v.group.rotation.y = pose.rotY;
      }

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

      if (!disposed && !paused) {
        const renderMs = performance.now() - frameStart;
        if (renderMs > 28) {
          rafId = 0;
          paceTimerId = window.setTimeout(() => {
            paceTimerId = 0;
            if (!disposed && !paused) {
              rafId = window.requestAnimationFrame(animate);
            }
          }, 18);
        } else {
          rafId = window.requestAnimationFrame(animate);
        }
      }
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
        if (paceTimerId) {
          window.clearTimeout(paceTimerId);
          paceTimerId = 0;
        }
      } else if (paused || (!rafId && !paceTimerId)) {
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
      ro?.disconnect();
      window.cancelAnimationFrame(rafId);
      if (paceTimerId) window.clearTimeout(paceTimerId);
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
