'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { SCHOOL_GRADES, type GradeBuilding } from '@/lib/school/grades';

interface SchoolBackdrop3DProps {
  selectedGradeId?: string | null;
  isActive?: boolean;
  onWebGLError?: () => void;
  onLowPerformance?: () => void;
}

function getWingDimensions(grade: GradeBuilding) {
  if (grade.wing === 'Explorer') {
    return { width: 4.4, height: 2.4, depth: 3.6, roofHeight: 1.4 };
  }
  if (grade.wing === 'Builder') {
    return { width: 4.0, height: 3.4, depth: 3.6, roofHeight: 1.7 };
  }
  return { width: 3.8, height: 4.6, depth: 3.8, roofHeight: 2.1 };
}

export default function SchoolBackdrop3D({
  selectedGradeId = null,
  isActive = true,
  onWebGLError,
  onLowPerformance,
}: SchoolBackdrop3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const selectedIdRef = useRef<string | null>(selectedGradeId);
  const isActiveRef = useRef<boolean>(isActive);
  const syncPlaybackRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    selectedIdRef.current = selectedGradeId;
  }, [selectedGradeId]);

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
    const daySky = new THREE.Color('#F7F8FC');
    const duskSky = new THREE.Color('#0B162C');
    const currentSky = daySky.clone();
    scene.background = currentSky;
    scene.fog = new THREE.Fog(currentSky.getHex(), 18, 68);

    const camera = new THREE.PerspectiveCamera(52, width / height, 0.1, 140);
    camera.position.set(0, 3.6, 26);

    // Lighting
    const ambient = new THREE.AmbientLight(0xffffff, 1.35);
    scene.add(ambient);
    const sun = new THREE.DirectionalLight(0xfff7dc, 1.15);
    sun.position.set(14, 24, 18);
    scene.add(sun);

    const outlineMat = track(new THREE.LineBasicMaterial({ color: 0x060e1c }));
    const creamWallMat = track(new THREE.MeshLambertMaterial({ color: 0xf7f8fc }));
    const darkNavyMat = track(new THREE.MeshLambertMaterial({ color: 0x060e1c }));
    const goldAccentMat = track(new THREE.MeshLambertMaterial({ color: 0xf5c518 }));

    const addOutlinedMesh = (
      parent: THREE.Object3D,
      geometry: THREE.BufferGeometry,
      material: THREE.Material,
    ) => {
      track(geometry);
      const mesh = new THREE.Mesh(geometry, material);
      const edges = track(new THREE.EdgesGeometry(geometry));
      const line = new THREE.LineSegments(edges, outlineMat);
      mesh.add(line);
      parent.add(mesh);
      return mesh;
    };

    // Ground & Grid
    const groundGeo = track(new THREE.PlaneGeometry(140, 180));
    const groundMat = track(new THREE.MeshLambertMaterial({ color: 0xedf0f7 }));
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, 0, -24);
    scene.add(ground);

    const grid = new THREE.GridHelper(140, 56, 0x060e1c, 0xcbd5e1);
    grid.position.set(0, 0.01, -24);
    (grid.material as THREE.Material).opacity = 0.35;
    (grid.material as THREE.Material).transparent = true;
    scene.add(grid);

    // Central Campus Walkway
    const pathGeo = track(new THREE.BoxGeometry(5.2, 0.06, 110));
    const pathMat = track(new THREE.MeshLambertMaterial({ color: 0xffffff }));
    const pathMesh = new THREE.Mesh(pathGeo, pathMat);
    pathMesh.position.set(0, 0.03, -22);
    scene.add(pathMesh);

    // School Front Gates (Sheet 00)
    const gateGroup = new THREE.Group();
    gateGroup.position.set(0, 0, 17);
    const leftPillar = addOutlinedMesh(gateGroup, new THREE.BoxGeometry(1.1, 4.2, 1.1), darkNavyMat);
    leftPillar.position.set(-3.4, 2.1, 0);
    const rightPillar = addOutlinedMesh(gateGroup, new THREE.BoxGeometry(1.1, 4.2, 1.1), darkNavyMat);
    rightPillar.position.set(3.4, 2.1, 0);
    const lintel = addOutlinedMesh(gateGroup, new THREE.BoxGeometry(8.2, 0.9, 1.2), goldAccentMat);
    lintel.position.set(0, 4.5, 0);
    scene.add(gateGroup);

    // 12 Gemstone Buildings along the avenue
    const buildingGroups: Array<{ id: string; group: THREE.Group; baseY: number }> = [];

    SCHOOL_GRADES.forEach((grade, index) => {
      const dims = getWingDimensions(grade);
      const side = index % 2 === 0 ? -1 : 1;
      const x = side * 6.4;
      const z = 11 - index * 5.6;

      const bGroup = new THREE.Group();
      bGroup.position.set(x, 0, z);
      bGroup.rotation.y = side * -0.14;

      // Main Cream Wall Body
      const body = addOutlinedMesh(
        bGroup,
        new THREE.BoxGeometry(dims.width, dims.height, dims.depth),
        creamWallMat,
      );
      body.position.y = dims.height / 2;

      // Gemstone Accent Material
      const gemMat = track(new THREE.MeshLambertMaterial({ color: grade.accentColor }));

      // Roof (4-sided pyramid / pitched roof)
      const roof = addOutlinedMesh(
        bGroup,
        new THREE.ConeGeometry(Math.max(dims.width, dims.depth) * 0.72, dims.roofHeight, 4),
        gemMat,
      );
      roof.rotation.y = Math.PI / 4;
      roof.position.y = dims.height + dims.roofHeight / 2;

      // Front Door facing the avenue
      const door = addOutlinedMesh(
        bGroup,
        new THREE.BoxGeometry(0.95, 1.5, 0.18),
        gemMat,
      );
      door.position.set(0, 0.75, dims.depth / 2 + 0.08);

      // Builder / Achiever tower accent
      if (grade.wing !== 'Explorer') {
        const tower = addOutlinedMesh(
          bGroup,
          new THREE.BoxGeometry(1.1, dims.height + 1.0, 1.1),
          creamWallMat,
        );
        tower.position.set(side * -1.4, (dims.height + 1.0) / 2, -0.8);
        const cap = addOutlinedMesh(bGroup, new THREE.ConeGeometry(0.85, 1.1, 4), gemMat);
        cap.rotation.y = Math.PI / 4;
        cap.position.set(side * -1.4, dims.height + 1.55, -0.8);
      }

      scene.add(bGroup);
      buildingGroups.push({ id: grade.id, group: bGroup, baseY: 0 });
    });

    // Scroll & Animation Loop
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

      // Camera glide along the avenue
      const camZ = 25 - currentProgress * 84;
      const camX = Math.sin(currentProgress * Math.PI * 3) * 1.15;
      const camY = 3.5 + Math.sin(currentProgress * Math.PI) * 1.2;
      camera.position.set(camX, camY, camZ);
      camera.lookAt(camX * 0.35, 2.2, camZ - 14);

      // Dusk sky blend at Sheet 09
      const duskFactor = Math.min(Math.max((currentProgress - 0.82) / 0.16, 0), 1);
      currentSky.copy(daySky).lerp(duskSky, duskFactor);
      if (scene.fog instanceof THREE.Fog) {
        scene.fog.color.copy(currentSky);
      }

      // Subtle highlight lift on the selected grade building
      for (const item of buildingGroups) {
        const isSelected = selectedIdRef.current === item.id;
        const targetY = isSelected ? 0.45 + Math.sin(elapsed * 3) * 0.1 : 0;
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
