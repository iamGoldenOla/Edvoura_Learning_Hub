'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { SCHOOL_GRADES, type GradeBuilding } from '@/lib/school/grades';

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

function getWingDimensions(grade: GradeBuilding) {
  if (grade.wing === 'Explorer') {
    return { width: 4.6, height: 2.5, depth: 3.8, roofHeight: 1.3, floors: 1 };
  }
  if (grade.wing === 'Builder') {
    return { width: 4.3, height: 3.6, depth: 3.8, roofHeight: 1.6, floors: 2 };
  }
  return { width: 4.1, height: 4.8, depth: 4.0, roofHeight: 2.0, floors: 3 };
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
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const daySky = new THREE.Color('#DCEEFF');
    const duskSky = new THREE.Color('#0B162C');
    const currentSky = daySky.clone();
    scene.background = currentSky;
    scene.fog = new THREE.Fog(currentSky.getHex(), 32, 110);

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 180);
    camera.position.set(4, 9.5, 34);

    // Lighting
    const ambient = new THREE.AmbientLight(0xffffff, 1.35);
    scene.add(ambient);
    const sun = new THREE.DirectionalLight(0xfff7dc, 1.15);
    sun.position.set(18, 32, 22);
    scene.add(sun);

    // Shared Materials
    const outlineMat = track(new THREE.LineBasicMaterial({ color: 0x060e1c }));
    const creamWallMat = track(new THREE.MeshLambertMaterial({ color: 0xf7f8fc }));
    const darkNavyMat = track(new THREE.MeshLambertMaterial({ color: 0x060e1c }));
    const goldAccentMat = track(new THREE.MeshLambertMaterial({ color: 0xf5c518 }));
    const whiteMat = track(new THREE.MeshLambertMaterial({ color: 0xffffff }));
    const treeTrunkMat = track(new THREE.MeshLambertMaterial({ color: 0x78350f }));
    const treeLeafMat = track(new THREE.MeshLambertMaterial({ color: 0x16a34a }));
    const distantCityMat = track(new THREE.MeshLambertMaterial({ color: 0xcbd5e1 }));

    const windowDayColor = new THREE.Color('#BAE6FD');
    const windowDuskColor = new THREE.Color('#FFD166');
    const windowMat = track(
      new THREE.MeshBasicMaterial({ color: windowDayColor.clone() }),
    );

    const dayLawnColor = new THREE.Color('#CFF0DB');
    const duskLawnColor = new THREE.Color('#142B22');
    const lawnMat = track(new THREE.MeshLambertMaterial({ color: dayLawnColor.clone() }));

    const addOutlinedMesh = (
      parent: THREE.Object3D,
      geometry: THREE.BufferGeometry,
      material: THREE.Material,
      gradeId?: string,
    ) => {
      track(geometry);
      const mesh = new THREE.Mesh(geometry, material);
      if (gradeId) mesh.userData.gradeId = gradeId;
      const edges = track(new THREE.EdgesGeometry(geometry));
      const line = new THREE.LineSegments(edges, outlineMat);
      mesh.add(line);
      parent.add(mesh);
      return mesh;
    };

    // Mint-Green Campus Lawn
    const groundGeo = track(new THREE.PlaneGeometry(200, 220));
    const ground = new THREE.Mesh(groundGeo, lawnMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, 0, -20);
    scene.add(ground);

    // Central Paved Walkway + Side Paths
    const walkwayMat = track(new THREE.MeshLambertMaterial({ color: 0xf1f5f9 }));
    const mainWalk = new THREE.Mesh(track(new THREE.BoxGeometry(5.6, 0.06, 130)), walkwayMat);
    mainWalk.position.set(0, 0.03, -18);
    scene.add(mainWalk);

    const plazaRing = new THREE.Mesh(track(new THREE.CylinderGeometry(5.8, 5.8, 0.07, 24)), walkwayMat);
    plazaRing.position.set(0, 0.035, 10);
    scene.add(plazaRing);

    // Blue Campus Pond + Sandy Rim
    const pondRim = new THREE.Mesh(
      track(new THREE.CylinderGeometry(9.5, 9.5, 0.05, 28)),
      track(new THREE.MeshLambertMaterial({ color: 0xfde68a })),
    );
    pondRim.position.set(19, 0.025, 12);
    pondRim.scale.set(1.2, 1, 0.75);
    scene.add(pondRim);

    const pondWater = new THREE.Mesh(
      track(new THREE.CylinderGeometry(8.4, 8.4, 0.07, 28)),
      track(new THREE.MeshLambertMaterial({ color: 0x60a5fa })),
    );
    pondWater.position.set(19, 0.04, 12);
    pondWater.scale.set(1.2, 1, 0.75);
    scene.add(pondWater);

    // Distant Neutral Skyline Blocks for Campus Horizon Depth
    for (let i = 0; i < 16; i++) {
      const bx = (i % 2 === 0 ? -1 : 1) * (28 + (i % 4) * 7);
      const bz = 24 - i * 6.5;
      const bh = 5 + (i % 5) * 2.2;
      const block = new THREE.Mesh(
        track(new THREE.BoxGeometry(5, bh, 5)),
        distantCityMat,
      );
      block.position.set(bx, bh / 2, bz);
      scene.add(block);
    }

    // Grand Campus Gate Archway (Sheet 00)
    const gateGroup = new THREE.Group();
    gateGroup.position.set(0, 0, 23);
    const leftGatePillar = addOutlinedMesh(gateGroup, new THREE.BoxGeometry(1.3, 5.2, 1.3), darkNavyMat);
    leftGatePillar.position.set(-4.2, 2.6, 0);
    const rightGatePillar = addOutlinedMesh(gateGroup, new THREE.BoxGeometry(1.3, 5.2, 1.3), darkNavyMat);
    rightGatePillar.position.set(4.2, 2.6, 0);
    const gateArch = addOutlinedMesh(gateGroup, new THREE.BoxGeometry(10.2, 1.2, 1.4), goldAccentMat);
    gateArch.position.set(0, 5.5, 0);
    const gateCrest = addOutlinedMesh(gateGroup, new THREE.BoxGeometry(2.4, 0.9, 1.5), darkNavyMat);
    gateCrest.position.set(0, 6.4, 0);
    scene.add(gateGroup);

    // Central Clock Tower (Plaza Landmark)
    const clockGroup = new THREE.Group();
    clockGroup.position.set(0, 0, 10);
    const towerBase = addOutlinedMesh(clockGroup, new THREE.BoxGeometry(2.6, 8.2, 2.6), creamWallMat);
    towerBase.position.y = 4.1;
    const towerRoof = addOutlinedMesh(
      clockGroup,
      new THREE.ConeGeometry(2.2, 2.5, 4),
      track(new THREE.MeshLambertMaterial({ color: 0x1d4ed8 })),
    );
    towerRoof.rotation.y = Math.PI / 4;
    towerRoof.position.y = 9.45;
    const clockDial = new THREE.Mesh(track(new THREE.CylinderGeometry(0.95, 0.95, 0.2, 20)), whiteMat);
    clockDial.rotation.x = Math.PI / 2;
    clockDial.position.set(0, 6.6, 1.32);
    clockGroup.add(clockDial);
    const minuteHand = new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 0.72, 0.08)), darkNavyMat);
    minuteHand.position.set(0, 6.85, 1.44);
    clockGroup.add(minuteHand);
    const hourHand = new THREE.Mesh(track(new THREE.BoxGeometry(0.5, 0.1, 0.08)), darkNavyMat);
    hourHand.position.set(0.22, 6.6, 1.44);
    clockGroup.add(hourHand);
    scene.add(clockGroup);

    // Special Campus Offices (Classroom Billboard, Columned Library, Staff Dome, Admissions Trophy)
    // 1. Live Classroom Stage with glowing billboard (x=-12, z=2)
    const stageGroup = new THREE.Group();
    stageGroup.position.set(-12.5, 0, 2);
    const stageHall = addOutlinedMesh(stageGroup, new THREE.BoxGeometry(5.6, 3.2, 4.4), creamWallMat);
    stageHall.position.y = 1.6;
    const billboardFrame = addOutlinedMesh(stageGroup, new THREE.BoxGeometry(4.4, 2.4, 0.3), darkNavyMat);
    billboardFrame.position.set(0, 4.4, 1.8);
    const billboardScreen = new THREE.Mesh(
      track(new THREE.PlaneGeometry(4.0, 2.0)),
      track(new THREE.MeshBasicMaterial({ color: 0x2563eb })),
    );
    billboardScreen.position.set(0, 4.4, 1.98);
    stageGroup.add(billboardScreen);
    scene.add(stageGroup);

    // 2. Greek-Columned School Library (x=12.5, z=-10)
    const libGroup = new THREE.Group();
    libGroup.position.set(12.5, 0, -10);
    const libBody = addOutlinedMesh(libGroup, new THREE.BoxGeometry(6.2, 3.6, 4.8), creamWallMat);
    libBody.position.y = 1.8;
    const libRoof = addOutlinedMesh(
      libGroup,
      new THREE.ConeGeometry(4.8, 1.8, 4),
      track(new THREE.MeshLambertMaterial({ color: 0x7e22ce })),
    );
    libRoof.rotation.y = Math.PI / 4;
    libRoof.position.y = 4.5;
    [-2.2, -0.75, 0.75, 2.2].forEach((cx) => {
      const col = addOutlinedMesh(libGroup, new THREE.CylinderGeometry(0.24, 0.28, 3.4, 10), whiteMat);
      col.position.set(cx, 1.7, 2.65);
    });
    scene.add(libGroup);

    // 3. Staff Room Dome (x=-12.5, z=-22)
    const staffGroup = new THREE.Group();
    staffGroup.position.set(-12.5, 0, -22);
    const staffBody = addOutlinedMesh(staffGroup, new THREE.BoxGeometry(5.6, 3.2, 4.6), creamWallMat);
    staffBody.position.y = 1.6;
    const dome = addOutlinedMesh(
      staffGroup,
      new THREE.SphereGeometry(2.1, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      goldAccentMat,
    );
    dome.position.y = 3.2;
    scene.add(staffGroup);

    // 4. Admissions & Awards Hall with Golden Trophy (x=12.5, z=-34)
    const admGroup = new THREE.Group();
    admGroup.position.set(12.5, 0, -34);
    const admBody = addOutlinedMesh(admGroup, new THREE.BoxGeometry(5.8, 3.4, 4.6), creamWallMat);
    admBody.position.y = 1.7;
    const admTrim = addOutlinedMesh(admGroup, new THREE.BoxGeometry(6.1, 0.45, 4.9), goldAccentMat);
    admTrim.position.y = 3.55;
    const trophyBase = addOutlinedMesh(admGroup, new THREE.BoxGeometry(1.1, 0.5, 1.1), darkNavyMat);
    trophyBase.position.y = 4.0;
    const trophyStem = addOutlinedMesh(admGroup, new THREE.CylinderGeometry(0.25, 0.4, 0.9, 10), goldAccentMat);
    trophyStem.position.y = 4.65;
    const trophyCup = addOutlinedMesh(admGroup, new THREE.CylinderGeometry(0.95, 0.45, 1.2, 12), goldAccentMat);
    trophyCup.position.y = 5.55;
    scene.add(admGroup);

    // 12 Gemstone Grade Buildings (Clickable & Hoverable)
    const clickableMeshes: THREE.Object3D[] = [];
    const buildingGroups: Array<{ id: string; grade: GradeBuilding; group: THREE.Group }> = [];

    SCHOOL_GRADES.forEach((grade, index) => {
      const dims = getWingDimensions(grade);
      const side = index % 2 === 0 ? -1 : 1;
      const x = side * 6.8;
      const z = 16 - index * 5.2;

      const bGroup = new THREE.Group();
      bGroup.position.set(x, 0, z);
      bGroup.rotation.y = side * -0.1;

      const body = addOutlinedMesh(
        bGroup,
        new THREE.BoxGeometry(dims.width, dims.height, dims.depth),
        creamWallMat,
        grade.id,
      );
      body.position.y = dims.height / 2;
      clickableMeshes.push(body);

      const gemMat = track(new THREE.MeshLambertMaterial({ color: grade.accentColor }));

      const roof = addOutlinedMesh(
        bGroup,
        new THREE.ConeGeometry(Math.max(dims.width, dims.depth) * 0.72, dims.roofHeight, 4),
        gemMat,
        grade.id,
      );
      roof.rotation.y = Math.PI / 4;
      roof.position.y = dims.height + dims.roofHeight / 2;
      clickableMeshes.push(roof);

      // Front Door
      const door = addOutlinedMesh(
        bGroup,
        new THREE.BoxGeometry(1.0, 1.5, 0.18),
        gemMat,
        grade.id,
      );
      door.position.set(0, 0.75, dims.depth / 2 + 0.08);

      // Grid of Glowing Windows on Front Facade
      const windowGeo = track(new THREE.BoxGeometry(0.62, 0.62, 0.1));
      for (let f = 0; f < dims.floors; f++) {
        for (const wx of [-1.25, 0, 1.25]) {
          if (f === 0 && wx === 0) continue; // door occupies center ground floor
          const win = new THREE.Mesh(windowGeo, windowMat);
          win.position.set(wx, 1.15 + f * 1.15, dims.depth / 2 + 0.04);
          win.userData.gradeId = grade.id;
          bGroup.add(win);
        }
      }

      // Builder/Achiever side spire
      if (grade.wing !== 'Explorer') {
        const tower = addOutlinedMesh(
          bGroup,
          new THREE.BoxGeometry(1.15, dims.height + 1.0, 1.15),
          creamWallMat,
          grade.id,
        );
        tower.position.set(side * -1.4, (dims.height + 1.0) / 2, -0.8);
        const cap = addOutlinedMesh(bGroup, new THREE.ConeGeometry(0.9, 1.15, 4), gemMat, grade.id);
        cap.rotation.y = Math.PI / 4;
        cap.position.set(side * -1.4, dims.height + 1.58, -0.8);
      }

      scene.add(bGroup);
      buildingGroups.push({ id: grade.id, grade, group: bGroup });
    });

    // Stylized Low-Poly Trees & Dusk Streetlamps
    const lampBulbs: THREE.MeshBasicMaterial[] = [];
    for (let i = 0; i < 22; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const tx = side * (3.6 + (i % 3) * 4.8);
      const tz = 20 - i * 3.1;
      if (Math.abs(tx) < 4.5 && tz > 6 && tz < 14) continue;
      const tree = new THREE.Group();
      tree.position.set(tx, 0, tz);
      const trunk = new THREE.Mesh(track(new THREE.CylinderGeometry(0.16, 0.2, 0.9, 6)), treeTrunkMat);
      trunk.position.y = 0.45;
      const crown = addOutlinedMesh(tree, new THREE.DodecahedronGeometry(0.85, 0), treeLeafMat);
      crown.position.y = 1.45;
      scene.add(tree);
    }

    for (let i = 0; i < 10; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const lz = 20 - i * 6.5;
      const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.1, 2.8, 6)), darkNavyMat);
      pole.position.set(side * 3.1, 1.4, lz);
      scene.add(pole);
      const bulbMat = track(new THREE.MeshBasicMaterial({ color: 0xfef08a }));
      lampBulbs.push(bulbMat);
      const bulb = new THREE.Mesh(track(new THREE.SphereGeometry(0.24, 8, 8)), bulbMat);
      bulb.position.set(side * 3.1, 2.9, lz);
      scene.add(bulb);
    }

    // Living Campus Population (walking avatars)
    const avatarColors = [0x1d4ed8, 0xdc2626, 0x15803d, 0x7e22ce, 0xf5c518, 0x0e7490];
    const avatars: Array<{
      group: THREE.Group;
      baseX: number;
      minZ: number;
      maxZ: number;
      speed: number;
      phase: number;
    }> = [];

    for (let i = 0; i < 18; i++) {
      const aGroup = new THREE.Group();
      const bodyMat = track(
        new THREE.MeshLambertMaterial({ color: avatarColors[i % avatarColors.length] }),
      );
      const torso = addOutlinedMesh(aGroup, new THREE.CylinderGeometry(0.22, 0.28, 0.72, 8), bodyMat);
      torso.position.y = 0.4;
      const head = addOutlinedMesh(aGroup, new THREE.SphereGeometry(0.22, 10, 10), creamWallMat);
      head.position.y = 0.96;
      const baseX = ((i % 5) - 2) * 1.1;
      const minZ = -38 + (i % 4) * 5;
      const maxZ = 20 - (i % 3) * 4;
      aGroup.position.set(baseX, 0, minZ + ((i * 7) % 25));
      scene.add(aGroup);
      avatars.push({
        group: aGroup,
        baseX,
        minZ,
        maxZ,
        speed: 0.7 + (i % 4) * 0.25,
        phase: i * 0.8,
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
      if (hit) {
        onSelectRef.current?.(hit);
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('click', handleClick);

    // Scroll, Playback Pause & Low-FPS Fallback Loop
    let targetProgress = 0;
    let currentProgress = 0;
    let rafId = 0;
    let disposed = false;
    let paused = false;
    let fpsWindowStart = performance.now();
    let fpsFrames = 0;
    let lowFpsSeconds = 0;
    let fallbackTriggered = false;

    const updateTargetScroll = () => {
      const maxScroll = Math.max(
        document.documentElement.scrollHeight - window.innerHeight,
        1,
      );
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

      // Camera glides along the campus, offset left/right by orbitOffset so the left sheet never hides the campus
      const baseZ = 28 - currentProgress * 72;
      const dist = Math.max(10, 20 + zoomOffsetRef.current);
      const angle = 0.35 + orbitOffsetRef.current + Math.sin(currentProgress * Math.PI * 2) * 0.25;
      const lookZ = baseZ - 11;
      const lookX = -2.2; // shifts campus visually toward the right/center of viewport
      camera.position.set(
        lookX + Math.sin(angle) * dist * 0.55,
        8.2 + Math.max(-3, zoomOffsetRef.current * 0.35),
        lookZ + Math.cos(angle) * dist * 0.72,
      );
      camera.lookAt(lookX, 2.2, lookZ);

      // Day/Dusk transition
      const duskFactor =
        forceDuskRef.current === true
          ? 1
          : forceDuskRef.current === false
          ? 0
          : Math.min(Math.max((currentProgress - 0.78) / 0.18, 0), 1);

      currentSky.copy(daySky).lerp(duskSky, duskFactor);
      if (scene.fog instanceof THREE.Fog) {
        scene.fog.color.copy(currentSky);
      }
      lawnMat.color.copy(dayLawnColor).lerp(duskLawnColor, duskFactor);
      windowMat.color.copy(windowDayColor).lerp(windowDuskColor, duskFactor);
      ambient.intensity = 1.35 - duskFactor * 0.65;

      // Clock hands animation
      minuteHand.rotation.z = -elapsed * 0.4;
      hourHand.rotation.z = -elapsed * 0.04;

      // Walking avatars
      for (const a of avatars) {
        const span = a.maxZ - a.minZ;
        const t = ((elapsed * a.speed + a.phase) % (span * 2));
        const z = t <= span ? a.minZ + t : a.maxZ - (t - span);
        a.group.position.z = z;
        a.group.position.y = Math.abs(Math.sin(elapsed * 6 + a.phase)) * 0.06;
      }

      // Selected building gentle lift
      for (const item of buildingGroups) {
        const isSelected = selectedIdRef.current === item.id;
        const targetY = isSelected ? 0.5 + Math.sin(elapsed * 3) * 0.12 : 0;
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
      for (const d of disposables) {
        d.dispose();
      }
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [onWebGLError, onLowPerformance]);

  return <div ref={containerRef} aria-hidden="true" className="fixed inset-0 z-0 pointer-events-none" />;
}
