'use client';

import React, { useEffect, useRef } from 'react';
import { SCHOOL_GRADES, getGradeCampusPosition } from '@/lib/school/grades';

/**
 * Full 2D Interactive Isometric School World (HTML5 Canvas).
 * Renders a vast isometric campus with extruded multi-part buildings, glass windows,
 * curved perimeter road with moving school buses & cars, oval sports track, lake,
 * drifting clouds, articulated walking student sprites, and scroll-linked camera pan.
 */
export default function SchoolBackdrop2D({
  selectedGradeId = null,
  isActive = true,
  forceDusk = false,
}: {
  selectedGradeId?: string | null;
  isActive?: boolean;
  forceDusk?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const selectedIdRef = useRef<string | null>(selectedGradeId);
  const isActiveRef = useRef<boolean>(isActive);
  const forceDuskRef = useRef<boolean>(forceDusk);

  useEffect(() => {
    selectedIdRef.current = selectedGradeId;
  }, [selectedGradeId]);

  useEffect(() => {
    isActiveRef.current = isActive;
  }, [isActive]);

  useEffect(() => {
    forceDuskRef.current = forceDusk;
  }, [forceDusk]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let disposed = false;
    let scrollProgress = 0;
    let targetProgress = 0;
    let cachedMaxScroll = 1;
    let viewW = window.innerWidth;
    let viewH = window.innerHeight;

    const refreshLayout = () => {
      viewW = window.innerWidth;
      viewH = window.innerHeight;
      cachedMaxScroll = Math.max(1, document.documentElement.scrollHeight - viewH);
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      refreshLayout();
      canvas.width = Math.floor(viewW * dpr);
      canvas.height = Math.floor(viewH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const updateScroll = () => {
      const scrollTop = Math.max(
        window.scrollY || 0,
        document.documentElement.scrollTop || 0,
        document.body.scrollTop || 0,
      );
      targetProgress = Math.min(1, Math.max(0, scrollTop / cachedMaxScroll));
    };

    resize();
    updateScroll();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(refreshLayout) : null;
    ro?.observe(document.body);
    window.addEventListener('resize', resize);
    window.addEventListener('scroll', updateScroll, { passive: true });

    // Isometric projection helper (world x, z -> screen sx, sy)
    const iso = (wx: number, wz: number, camX: number, camY: number, scale: number) => {
      const ix = (wx - wz) * 0.866 * scale;
      const iy = (wx + wz) * 0.5 * scale;
      return {
        x: window.innerWidth * 0.62 + ix - camX,
        y: window.innerHeight * 0.42 + iy - camY,
      };
    };

    const drawIsoBox = (
      wx: number,
      wz: number,
      w: number,
      d: number,
      h: number,
      wallLeft: string,
      wallRight: string,
      roofColor: string,
      camX: number,
      camY: number,
      scale: number,
      windowGlow: string,
      label?: string,
      isSelected?: boolean,
    ) => {
      const p0 = iso(wx - w / 2, wz - d / 2, camX, camY, scale);
      const p1 = iso(wx + w / 2, wz - d / 2, camX, camY, scale);
      const p2 = iso(wx + w / 2, wz + d / 2, camX, camY, scale);
      const p3 = iso(wx - w / 2, wz + d / 2, camX, camY, scale);
      const elev = h * scale;

      // Ground shadow
      ctx.fillStyle = 'rgba(6, 14, 28, 0.14)';
      ctx.beginPath();
      ctx.moveTo(p0.x + 8, p0.y + 6);
      ctx.lineTo(p1.x + 12, p1.y + 8);
      ctx.lineTo(p2.x + 12, p2.y + 8);
      ctx.lineTo(p3.x + 8, p3.y + 6);
      ctx.closePath();
      ctx.fill();

      // Left face (p3 -> p2)
      ctx.fillStyle = wallLeft;
      ctx.strokeStyle = isSelected ? '#F5C518' : '#060E1C';
      ctx.lineWidth = isSelected ? 3 : 2;
      ctx.beginPath();
      ctx.moveTo(p3.x, p3.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.lineTo(p2.x, p2.y - elev);
      ctx.lineTo(p3.x, p3.y - elev);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Right face (p2 -> p1)
      ctx.fillStyle = wallRight;
      ctx.beginPath();
      ctx.moveTo(p2.x, p2.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(p1.x, p1.y - elev);
      ctx.lineTo(p2.x, p2.y - elev);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Windows on Left & Right facades
      ctx.fillStyle = windowGlow;
      for (let f = 0; f < 2; f++) {
        const wy = elev * (0.35 + f * 0.35);
        for (let t = 0.25; t <= 0.75; t += 0.25) {
          const lx = p3.x + (p2.x - p3.x) * t;
          const ly = p3.y + (p2.y - p3.y) * t - wy;
          ctx.fillRect(lx - 3, ly - 4, 6, 7);
          const rx = p2.x + (p1.x - p2.x) * t;
          const ry = p2.y + (p1.y - p2.y) * t - wy;
          ctx.fillRect(rx - 3, ry - 4, 6, 7);
        }
      }

      // Modern Architectural Roof Slab with Green-Roof Planter Lawn
      ctx.fillStyle = roofColor;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y - elev);
      ctx.lineTo(p1.x, p1.y - elev);
      ctx.lineTo(p2.x, p2.y - elev);
      ctx.lineTo(p3.x, p3.y - elev);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inset Green-Roof Planter Bed
      const cxRoof = (p0.x + p2.x) / 2;
      const cyRoof = (p0.y + p2.y) / 2 - elev;
      ctx.fillStyle = '#4ADE80';
      ctx.beginPath();
      ctx.moveTo(cxRoof + (p0.x - cxRoof) * 0.68, cyRoof + (p0.y - elev - cyRoof) * 0.68);
      ctx.lineTo(cxRoof + (p1.x - cxRoof) * 0.68, cyRoof + (p1.y - elev - cyRoof) * 0.68);
      ctx.lineTo(cxRoof + (p2.x - cxRoof) * 0.68, cyRoof + (p2.y - elev - cyRoof) * 0.68);
      ctx.lineTo(cxRoof + (p3.x - cxRoof) * 0.68, cyRoof + (p3.y - elev - cyRoof) * 0.68);
      ctx.closePath();
      ctx.fill();

      // Crisp Sign Badge
      if (label) {
        ctx.font = '900 10px system-ui, sans-serif';
        const tw = ctx.measureText(label).width + 12;
        const bx = cxRoof - tw / 2;
        const by = cyRoof - 22;
        ctx.fillStyle = '#060E1C';
        ctx.fillRect(bx, by, tw, 16);
        ctx.fillStyle = '#F5C518';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, cxRoof, by + 8);
      }
    };

    const startTime = performance.now();
    const reduced = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    let lastDraw = 0;

    const render = (now: number) => {
      if (disposed) return;
      rafId = requestAnimationFrame(render);
      if (document.hidden || !isActiveRef.current) return;
      if (now - lastDraw < 32 && lastDraw !== 0) return;
      lastDraw = now;

      const t = (now - startTime) / 1000;
      const animT = reduced ? 0 : t;

      scrollProgress += (targetProgress - scrollProgress) * 0.1;
      const dusk = forceDuskRef.current ? 1 : Math.min(1, Math.max(0, (scrollProgress - 0.78) / 0.18));

      const W = viewW;
      const H = viewH;
      const scale = W < 640 ? 9 : 13;

      // Sky gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, H);
      if (dusk > 0.5) {
        skyGrad.addColorStop(0, '#060E1C');
        skyGrad.addColorStop(1, '#1A2D4F');
      } else {
        skyGrad.addColorStop(0, '#CFE8FF');
        skyGrad.addColorStop(0.55, '#E4F5EA');
        skyGrad.addColorStop(1, '#BDE8CE');
      }
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, W, H);

      // Drifting Clouds
      ctx.fillStyle = dusk > 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.85)';
      for (let i = 0; i < 5; i++) {
        const cx = ((i * 340 + animT * (14 + i * 3)) % (W + 240)) - 120;
        const cy = 65 + (i % 3) * 42;
        ctx.beginPath();
        ctx.roundRect(cx, cy, 110, 26, 13);
        ctx.fill();
      }

      // Camera Pan along Campus Spine
      const camX = (scrollProgress - 0.5) * 140;
      const camY = (scrollProgress - 0.35) * 320;

      // Vast Campus Lawn Diamond
      const g0 = iso(-38, -50, camX, camY, scale);
      const g1 = iso(38, -50, camX, camY, scale);
      const g2 = iso(38, 38, camX, camY, scale);
      const g3 = iso(-38, 38, camX, camY, scale);
      ctx.fillStyle = dusk > 0.5 ? '#153024' : '#BFEAD0';
      ctx.strokeStyle = '#060E1C';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(g0.x, g0.y);
      ctx.lineTo(g1.x, g1.y);
      ctx.lineTo(g2.x, g2.y);
      ctx.lineTo(g3.x, g3.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Perimeter Asphalt Road Loop
      const rOuter = [
        iso(-27, -45, camX, camY, scale),
        iso(27, -45, camX, camY, scale),
        iso(27, 32, camX, camY, scale),
        iso(-27, 32, camX, camY, scale),
      ];
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 3.2 * scale;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(rOuter[0].x, rOuter[0].y);
      ctx.lineTo(rOuter[1].x, rOuter[1].y);
      ctx.lineTo(rOuter[2].x, rOuter[2].y);
      ctx.lineTo(rOuter[3].x, rOuter[3].y);
      ctx.closePath();
      ctx.stroke();

      // Dashed Road Centerline
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 10]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Lake & Oval Track
      const lakePos = iso(0, -10, camX, camY, scale);
      ctx.fillStyle = '#60A5FA';
      ctx.strokeStyle = '#FDE68A';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(lakePos.x, lakePos.y, 3.8 * scale, 2.1 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const trackPos = iso(0, -34, camX, camY, scale);
      ctx.fillStyle = '#DC4A38';
      ctx.strokeStyle = '#060E1C';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(trackPos.x, trackPos.y, 8.2 * scale, 4.2 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#15803D';
      ctx.beginPath();
      ctx.ellipse(trackPos.x, trackPos.y, 5.4 * scale, 2.5 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      // Swimming pool beside track
      ctx.fillStyle = '#06B6D4';
      ctx.fillRect(trackPos.x - 1.8 * scale, trackPos.y + 3.0 * scale, 3.6 * scale, 1.4 * scale);

      // Central Stone Walkway
      const wTop = iso(0, -32, camX, camY, scale);
      const wBot = iso(0, 30, camX, camY, scale);
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 2.6 * scale;
      ctx.beginPath();
      ctx.moveTo(wTop.x, wTop.y);
      ctx.lineTo(wBot.x, wBot.y);
      ctx.stroke();

      const winGlow = dusk > 0.5 ? '#FFD166' : '#BAE6FD';

      // Draw Buildings sorted back-to-front by (x + z) for crisp isometric painter's order
      const buildings = [
        ...SCHOOL_GRADES.map((g) => {
          const pos = getGradeCampusPosition(g.gradeNumber);
          return {
            key: g.id,
            x: pos.x,
            z: pos.z,
            w: 4.5,
            d: 3.8,
            h: 2.2 + (g.wing === 'Explorer' ? 0 : g.wing === 'Builder' ? 1 : 2) * 0.9,
            roof: g.accentColor,
            label: `G${g.gradeNumber} ${g.gemstoneName}`,
            isSelected: selectedIdRef.current === g.id,
          };
        }),
        {
          key: 'admin',
          x: 0,
          z: 16,
          w: 5.2,
          d: 4.2,
          h: 3.8,
          roof: '#1E293B',
          label: 'ADMIN HALL',
          isSelected: false,
        },
        {
          key: 'library',
          x: -16,
          z: -22,
          w: 5.0,
          d: 4.0,
          h: 3.2,
          roof: '#7E22CE',
          label: 'LIBRARY',
          isSelected: false,
        },
        {
          key: 'science',
          x: 16,
          z: -22,
          w: 5.0,
          d: 4.0,
          h: 3.2,
          roof: '#0E7490',
          label: 'SCIENCE LAB',
          isSelected: false,
        },
      ].sort((a, b) => a.x + a.z - (b.x + b.z));

      for (const b of buildings) {
        drawIsoBox(
          b.x,
          b.z,
          b.w,
          b.d,
          b.h,
          '#FFFFFF',
          '#E2E8F0',
          b.roof,
          camX,
          camY,
          scale,
          winGlow,
          b.label,
          b.isSelected,
        );
      }

      // Moving School Buses & Cars on Perimeter Loop
      const sampleLoop = (u: number) => {
        const p = ((u % 1) + 1) % 1;
        if (p < 0.25) return { x: -27 + (p / 0.25) * 54, z: 32 };
        if (p < 0.5) return { x: 27, z: 32 - ((p - 0.25) / 0.25) * 77 };
        if (p < 0.75) return { x: 27 - ((p - 0.5) / 0.25) * 54, z: -45 };
        return { x: -27, z: -45 + ((p - 0.75) / 0.25) * 77 };
      };

      for (let v = 0; v < 4; v++) {
        const isBus = v < 2;
        const pos = sampleLoop(v * 0.25 + animT * 0.035);
        const sp = iso(pos.x, pos.z, camX, camY, scale);
        ctx.fillStyle = isBus ? '#F5C518' : v === 2 ? '#1D4ED8' : '#DC2626';
        ctx.strokeStyle = '#060E1C';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(sp.x - (isBus ? 14 : 10), sp.y - 8, isBus ? 28 : 20, 14, 4);
        ctx.fill();
        ctx.stroke();
      }

      // Animated Walking Student Sprites
      for (let s = 0; s < 14; s++) {
        const z = -26 + ((s * 6 + animT * (2.5 + (s % 3))) % 52);
        const x = ((s % 5) - 2) * 1.4;
        const sp = iso(x, z, camX, camY, scale);
        const bob = Math.abs(Math.sin(animT * 6 + s)) * 3;
        ctx.fillStyle = SCHOOL_GRADES[s % 12].accentColor;
        ctx.strokeStyle = '#060E1C';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(sp.x - 3, sp.y - 10 - bob, 6, 9, 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#F1C27D';
        ctx.beginPath();
        ctx.arc(sp.x, sp.y - 13 - bob, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    };

    rafId = requestAnimationFrame(render);

    return () => {
      disposed = true;
      ro?.disconnect();
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', updateScroll);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 block h-full w-full"
    />
  );
}
