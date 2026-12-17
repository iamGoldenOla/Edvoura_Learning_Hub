import * as THREE from 'three';

/**
 * Ensures classroom seat tags never expose raw email addresses (e.g. parent@gmail.com).
 */
export function sanitizeDisplayName(rawName: string | null | undefined, fallback = 'Scholar'): string {
  const cleaned = (rawName || '').trim();
  if (!cleaned) return fallback;
  if (!cleaned.includes('@')) {
    return cleaned;
  }
  const localPart = cleaned.split('@')[0] || fallback;
  const words = localPart
    .replace(/[0-9]+/g, ' ')
    .replace(/[._-]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return fallback;
  return words
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

/**
 * Processes an upper-body avatar portrait onto a transparent-background 2D canvas:
 * - Only clearly cool/blue or neutral-bright uniform studio backdrops are flood-keyed
 *   from outside a strict inner head/face/torso protection ellipse (zero holes on any skin tone!).
 * - Warm/interior backdrops (e.g. Tutor Edina) or custom uploaded photos receive a crisp
 *   feathered studio bust silhouette mask so portraits stay 100% rich and solid.
 */
function renderCutoutToCanvas(img: HTMLImageElement, canvas: HTMLCanvasElement) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, w, h);

  // Top-centered cover draw so crowns/hair are never cropped
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const drawW = img.naturalWidth * scale;
  const drawH = img.naturalHeight * scale;
  const dx = (w - drawW) * 0.5;
  const dy = 0;

  ctx.drawImage(img, dx, dy, drawW, drawH);

  let imageData: ImageData;
  try {
    imageData = ctx.getImageData(0, 0, w, h);
  } catch {
    ctx.globalCompositeOperation = 'destination-in';
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.44, w * 0.24, w * 0.5, h * 0.48, w * 0.5);
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(0.8, 'rgba(0,0,0,0.98)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
    return;
  }

  const data = imageData.data;

  // Sample top-left & top-right corner patches to inspect backdrop hue & uniformity
  const samplePatch = (sx: number, sy: number) => {
    let r = 0;
    let g = 0;
    let b = 0;
    let count = 0;
    for (let y = sy; y < sy + 8; y++) {
      for (let x = sx; x < sx + 8; x++) {
        const idx = (y * w + x) * 4;
        r += data[idx];
        g += data[idx + 1];
        b += data[idx + 2];
        count++;
      }
    }
    return [r / count, g / count, b / count];
  };

  const [r1, g1, b1] = samplePatch(2, 2);
  const [r2, g2, b2] = samplePatch(w - 10, 2);
  const cornerDiff = Math.hypot(r1 - r2, g1 - g2, b1 - b2);
  const bgR = (r1 + r2) * 0.5;
  const bgG = (g1 + g2) * 0.5;
  const bgB = (b1 + b2) * 0.5;

  const isCoolBlueStudio = bgB > bgR + 24 && bgB > 70;
  const isNeutralBrightStudio =
    Math.min(bgR, bgG, bgB) > 195 && Math.max(bgR, bgG, bgB) - Math.min(bgR, bgG, bgB) < 22;

  if (cornerDiff < 38 && (isCoolBlueStudio || isNeutralBrightStudio)) {
    const visited = new Uint8Array(w * h);
    const queue = new Int32Array(w * h);
    let qHead = 0;
    let qTail = 0;

    const hardThresh = 44;
    const softThresh = 70;

    // Protected central ellipse covering head, forehead, cheeks, eyes & chest so face is 100% untouchable
    const isProtectedCore = (px: number, py: number) => {
      const nx = (px - w * 0.5) / (w * 0.25);
      const ny = (py - h * 0.44) / (h * 0.36);
      return nx * nx + ny * ny <= 1.0;
    };

    const colorDist = (pIdx: number) => {
      const i = pIdx * 4;
      return Math.hypot(data[i] - bgR, data[i + 1] - bgG, data[i + 2] - bgB);
    };

    const seedIfBg = (x: number, y: number) => {
      if (isProtectedCore(x, y)) return;
      const p = y * w + x;
      if (visited[p]) return;
      if (colorDist(p) <= softThresh) {
        visited[p] = 1;
        queue[qTail++] = p;
      }
    };

    for (let x = 0; x < w; x++) {
      seedIfBg(x, 0);
      seedIfBg(x, 1);
    }
    for (let y = 0; y < Math.floor(h * 0.78); y++) {
      seedIfBg(0, y);
      seedIfBg(w - 1, y);
    }

    while (qHead < qTail) {
      const p = queue[qHead++];
      const px = p % w;
      const py = (p - px) / w;
      if (isProtectedCore(px, py)) continue;

      const d = colorDist(p);
      const alphaFactor =
        d <= hardThresh ? 0 : Math.min(1, (d - hardThresh) / (softThresh - hardThresh));
      data[p * 4 + 3] = Math.round(255 * alphaFactor);

      if (d <= hardThresh + 12) {
        const neighbors = [
          px > 0 ? p - 1 : -1,
          px < w - 1 ? p + 1 : -1,
          py > 0 ? p - w : -1,
          py < h - 1 ? p + w : -1,
        ];
        for (const np of neighbors) {
          if (np >= 0 && !visited[np]) {
            const nx = np % w;
            const ny = (np - nx) / w;
            if (!isProtectedCore(nx, ny) && colorDist(np) <= softThresh) {
              visited[np] = 1;
              queue[qTail++] = np;
            }
          }
        }
      }
    }

    for (let y = 0; y < h; y++) {
      const ny = y / h;
      const bottomFade = ny > 0.88 ? Math.max(0, 1 - (ny - 0.88) / 0.12) : 1;
      for (let x = 0; x < w; x++) {
        const edgeFade = Math.min(x / 10, (w - 1 - x) / 10, 1);
        const idx = (y * w + x) * 4 + 3;
        data[idx] = Math.round(data[idx] * bottomFade * edgeFade);
      }
    }
    ctx.putImageData(imageData, 0, 0);
  } else {
    // Rich warm interior or custom photo: apply smooth studio bust vignette mask with zero skin holes
    ctx.putImageData(imageData, 0, 0);
    ctx.globalCompositeOperation = 'destination-in';
    const maskGrad = ctx.createRadialGradient(w * 0.5, h * 0.45, w * 0.28, w * 0.5, h * 0.48, w * 0.5);
    maskGrad.addColorStop(0, 'rgba(0,0,0,1)');
    maskGrad.addColorStop(0.75, 'rgba(0,0,0,0.98)');
    maskGrad.addColorStop(0.95, 'rgba(0,0,0,0.35)');
    maskGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = maskGrad;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
  }
}

function drawSpeechNameTag(opts: {
  name: string;
  sublabel: string;
  accentColor: string;
  isSelf?: boolean;
  isTutor?: boolean;
}): { sprite: THREE.Sprite; tex: THREE.CanvasTexture; mat: THREE.SpriteMaterial } {
  const canvas = document.createElement('canvas');
  canvas.width = 380;
  canvas.height = 112;
  const ctx = canvas.getContext('2d')!;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const pillBg = opts.isSelf
    ? '#2563EB'
    : opts.isTutor
    ? '#0F172A'
    : 'rgba(15, 23, 42, 0.94)';

  ctx.fillStyle = pillBg;
  ctx.beginPath();
  ctx.roundRect(22, 10, 336, 78, 18);
  ctx.fill();
  ctx.strokeStyle = opts.accentColor;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = pillBg;
  ctx.beginPath();
  ctx.moveTo(176, 86);
  ctx.lineTo(204, 86);
  ctx.lineTo(190, 104);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = opts.accentColor;
  ctx.beginPath();
  ctx.arc(54, 38, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'left';
  ctx.font = '900 24px system-ui, sans-serif';
  const titleText = opts.isSelf ? `${opts.name.slice(0, 14)} · YOU` : opts.name.slice(0, 18);
  ctx.fillText(titleText, 70, 46);

  ctx.fillStyle = opts.isSelf ? '#DBEAFE' : opts.accentColor;
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText(opts.sublabel.slice(0, 26), 70, 72);

  tex.needsUpdate = true;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.38, 0.41, 1);
  return { sprite, tex, mat };
}

function createBackSilhouetteTexture(shirtColor: string, hairColor: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 330;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 330);

  // Clean hoodie/shirt back silhouette
  ctx.fillStyle = shirtColor || '#1D4ED8';
  ctx.beginPath();
  ctx.moveTo(32, 330);
  ctx.quadraticCurveTo(36, 198, 128, 192);
  ctx.quadraticCurveTo(220, 198, 224, 330);
  ctx.closePath();
  ctx.fill();

  // Back of head / hair crown silhouette
  ctx.fillStyle = hairColor || '#1E293B';
  ctx.beginPath();
  ctx.ellipse(128, 118, 56, 66, 0, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface StudioAvatarInstance {
  group: THREE.Group;
  cutoutMesh: THREE.Mesh;
  faceCamera: (camera: THREE.Camera) => void;
  dispose: () => void;
}

/**
 * Creates a live, Z-buffered photorealistic studio character cutout seated behind a desk
 * or standing beside the front podium, complete with floating speech-bubble name tag.
 *
 * Pass `fixedFacingRotationY` when a student faces a fixed classroom board (-Z = Math.PI)
 * so rear camera views naturally show a matching back-of-head & shirt silhouette instead
 * of looking backward away from the board!
 */
export function createStudioAvatarCharacter(opts: {
  name: string;
  sublabel: string;
  portraitSrc: string;
  accentColor?: string;
  shirtColor?: string;
  hairColor?: string;
  isSelf?: boolean;
  isTutor?: boolean;
  scale?: number;
  fixedFacingRotationY?: number;
}): StudioAvatarInstance {
  const safeName = sanitizeDisplayName(opts.name, opts.isTutor ? 'Tutor' : 'Scholar');
  const group = new THREE.Group();
  const s = opts.scale ?? (opts.isTutor ? 1.24 : 1.0);

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 330;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.arc(128, 128, 72, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 54px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(safeName.charAt(0).toUpperCase(), 128, 146);

  const cutoutTex = new THREE.CanvasTexture(canvas);
  cutoutTex.colorSpace = THREE.SRGBColorSpace;

  if (typeof Image !== 'undefined' && opts.portraitSrc) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      renderCutoutToCanvas(img, canvas);
      cutoutTex.needsUpdate = true;
    };
    img.src = opts.portraitSrc;
  }

  const cutoutGeo = new THREE.PlaneGeometry(0.92 * s, 1.18 * s);
  const useFixedFacing = typeof opts.fixedFacingRotationY === 'number';
  const cutoutMat = new THREE.MeshBasicMaterial({
    map: cutoutTex,
    transparent: true,
    alphaTest: 0.08,
    side: useFixedFacing ? THREE.FrontSide : THREE.DoubleSide,
  });
  const cutoutMesh = new THREE.Mesh(cutoutGeo, cutoutMat);
  cutoutMesh.position.set(0, 0.59 * s, 0);
  if (useFixedFacing) {
    cutoutMesh.rotation.y = opts.fixedFacingRotationY!;
  }
  group.add(cutoutMesh);

  let backMesh: THREE.Mesh | null = null;
  let backTex: THREE.CanvasTexture | null = null;
  let backMat: THREE.MeshBasicMaterial | null = null;
  if (useFixedFacing) {
    backTex = createBackSilhouetteTexture(opts.shirtColor || '#2563EB', opts.hairColor || '#1E293B');
    backMat = new THREE.MeshBasicMaterial({
      map: backTex,
      transparent: true,
      alphaTest: 0.08,
      side: THREE.FrontSide,
    });
    backMesh = new THREE.Mesh(cutoutGeo, backMat);
    backMesh.position.set(0, 0.59 * s, 0);
    backMesh.rotation.y = opts.fixedFacingRotationY! + Math.PI;
    group.add(backMesh);
  }

  const badge = drawSpeechNameTag({
    name: safeName,
    sublabel: opts.sublabel,
    accentColor: opts.accentColor || (opts.isSelf ? '#34D399' : opts.isTutor ? '#F5C518' : '#60A5FA'),
    isSelf: opts.isSelf,
    isTutor: opts.isTutor,
  });
  badge.sprite.position.set(0, 1.38 * s, 0.02);
  group.add(badge.sprite);

  const worldPos = new THREE.Vector3();
  const faceCamera = (camera: THREE.Camera) => {
    if (useFixedFacing) return;
    cutoutMesh.getWorldPosition(worldPos);
    cutoutMesh.lookAt(camera.position.x, worldPos.y, camera.position.z);
  };

  const dispose = () => {
    cutoutGeo.dispose();
    cutoutMat.dispose();
    cutoutTex.dispose();
    backMat?.dispose();
    backTex?.dispose();
    badge.tex.dispose();
    badge.mat.dispose();
  };

  return { group, cutoutMesh, faceCamera, dispose };
}
