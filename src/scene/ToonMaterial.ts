import * as THREE from 'three';

export const ANIME_PALETTE = {
  sky: 0x7fd1d8,
  fog: 0xa8e4e8,
  sunlight: 0xfff5e0,
  hemiSky: 0x9be7f0,
  hemiGround: 0x6b7a8f,
  ink: 0x1d222b,
  creamWall: 0xf4efe6,
  warmSand: 0xe8dfd1,
  slateRoof: 0x5c7c89,
  deepSlate: 0x3f5763,
  asphalt: 0x4a525d,
  sidewalk: 0xd8d2c7,
  postboxRed: 0xd94e43,
  awningGold: 0xf2b84b,
  seaBlue: 0x1f8ac0,
  woodWarm: 0x9e6f4a,
  foliageGreen: 0x62a87c,
  foliageTeal: 0x4b8f7a,
  railingBlue: 0x4c7c93,
};

let sharedGradientMap: THREE.DataTexture | null = null;

export function getToonGradientMap(): THREE.DataTexture {
  if (sharedGradientMap) return sharedGradientMap;
  // 3-step toon ramp: deep shadow band, midtone band, sunlit highlight band
  const steps = new Uint8Array([92, 192, 255]);
  const tex = new THREE.DataTexture(steps, 3, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  sharedGradientMap = tex;
  return tex;
}

export function createToonMaterial(
  params: THREE.MeshToonMaterialParameters
): THREE.MeshToonMaterial {
  return new THREE.MeshToonMaterial({
    gradientMap: getToonGradientMap(),
    ...params,
  });
}

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  anisotropy = 4,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createRoadTexture(anisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Weathered asphalt base
  ctx.fillStyle = '#4a525d';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle hand-painted asphalt streaks & grain
  for (let i = 0; i < 900; i++) {
    const x = (Math.sin(i * 19.3) * 0.5 + 0.5) * 512;
    const y = (Math.cos(i * 47.7) * 0.5 + 0.5) * 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(20,25,32,0.06)';
    ctx.fillRect(x, y, 4 + (i % 6), 2 + (i % 4));
  }

  // Crisp white outer lane lines
  ctx.fillStyle = '#f5f4ef';
  ctx.fillRect(28, 0, 14, 512);
  ctx.fillRect(512 - 42, 0, 14, 512);

  // Dashed center line
  ctx.fillStyle = '#f2e8cf';
  for (let y = 16; y < 512; y += 128) {
    ctx.fillRect(250, y, 12, 74);
  }

  return finalizeColorTexture(canvas, anisotropy, 1, 6);
}

export function createCrosswalkTexture(anisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#4a525d';
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = '#f6f4ee';
  const stripeCount = 6;
  const gap = 512 / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    ctx.fillRect(i * gap + 18, 22, gap - 36, 212);
  }

  return finalizeColorTexture(canvas, anisotropy, 1, 1);
}

export function createManholeTexture(anisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#3c434d';
  ctx.beginPath();
  ctx.arc(128, 128, 122, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#1d222b';
  ctx.lineWidth = 10;
  ctx.stroke();

  ctx.strokeStyle = '#5c6673';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(128, 128, 92, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(128, 128, 52, 0, Math.PI * 2);
  ctx.stroke();

  // Radial wave motif
  for (let a = 0; a < 8; a++) {
    const ang = (a / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(ang) * 52, 128 + Math.sin(ang) * 52);
    ctx.lineTo(128 + Math.cos(ang) * 92, 128 + Math.sin(ang) * 92);
    ctx.stroke();
  }

  return finalizeColorTexture(canvas, anisotropy, 1, 1);
}

export function createSlidingDoorTexture(
  accentHex = '#5c7c89',
  anisotropy = 4
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#9e6f4a';
  ctx.fillRect(0, 0, 512, 256);

  // Two sliding door panels
  const drawPanel = (px: number) => {
    ctx.fillStyle = '#1d222b';
    ctx.fillRect(px + 8, 12, 236, 232);
    ctx.fillStyle = '#c8e4ea';
    ctx.fillRect(px + 18, 22, 216, 130);

    // Subtle glass reflection diagonal
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.moveTo(px + 34, 22);
    ctx.lineTo(px + 78, 22);
    ctx.lineTo(px + 34, 140);
    ctx.closePath();
    ctx.fill();

    // Lower wooden / painted kickplate
    ctx.fillStyle = accentHex;
    ctx.fillRect(px + 18, 160, 216, 74);

    // Lattice bars
    ctx.fillStyle = '#8b5e3c';
    ctx.fillRect(px + 122, 22, 10, 130);
    ctx.fillRect(px + 18, 84, 216, 10);
  };

  drawPanel(4);
  drawPanel(256);

  return finalizeColorTexture(canvas, anisotropy, 1, 1);
}

export function createAwningTexture(
  colorA: string,
  colorB: string,
  anisotropy = 4
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const stripes = 8;
  const w = 512 / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? colorA : colorB;
    ctx.fillRect(i * w, 0, w + 1, 256);
    ctx.fillStyle = '#1d222b';
    ctx.fillRect(i * w, 0, 4, 256);
  }
  ctx.fillStyle = '#1d222b';
  ctx.fillRect(0, 240, 512, 16);

  return finalizeColorTexture(canvas, anisotropy, 1, 1);
}

export function createVendingPanelTexture(anisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#eaf7fb';
  ctx.fillRect(0, 0, 256, 384);

  const canColors = ['#35b5c4', '#f2b84b', '#d94e43', '#62a87c', '#4a7ec7', '#f0829c'];
  for (let row = 0; row < 3; row++) {
    const ry = 22 + row * 82;
    ctx.fillStyle = '#cbdce3';
    ctx.fillRect(14, ry + 52, 228, 12);
    for (let col = 0; col < 6; col++) {
      const cx = 22 + col * 36;
      ctx.fillStyle = canColors[(row * 2 + col) % canColors.length];
      ctx.fillRect(cx, ry + 10, 24, 38);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx + 4, ry + 14, 6, 22);
      ctx.strokeStyle = '#1d222b';
      ctx.lineWidth = 3;
      ctx.strokeRect(cx, ry + 10, 24, 38);
      // Price button
      ctx.fillStyle = '#222831';
      ctx.fillRect(cx + 2, ry + 54, 20, 7);
    }
  }

  // Pickup flap at bottom
  ctx.fillStyle = '#2d3642';
  ctx.fillRect(24, 290, 208, 66);
  ctx.strokeStyle = '#1d222b';
  ctx.lineWidth = 5;
  ctx.strokeRect(24, 290, 208, 66);

  return finalizeColorTexture(canvas, anisotropy, 1, 1);
}

export function createRoadSignTexture(
  topText: string,
  subText: string,
  bgHex: string,
  textHex = '#ffffff',
  anisotropy = 4
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 14;
  ctx.strokeRect(14, 14, 228, 228);

  ctx.fillStyle = textHex;
  ctx.textAlign = 'center';
  ctx.font = '900 44px sans-serif';
  ctx.fillText(topText, 128, 118);
  ctx.font = '800 32px sans-serif';
  ctx.fillText(subText, 128, 172);

  return finalizeColorTexture(canvas, anisotropy, 1, 1);
}

export function createPlasterWallTexture(
  baseHex = '#f4efe6',
  anisotropy = 4
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 320; i++) {
    const x = (Math.sin(i * 31.7) * 0.5 + 0.5) * 256;
    const y = (Math.cos(i * 71.1) * 0.5 + 0.5) * 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(120,110,95,0.06)';
    ctx.fillRect(x, y, 8, 6);
  }

  return finalizeColorTexture(canvas, anisotropy, 2, 2);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(29, 34, 43, 0.55)');
  grad.addColorStop(0.6, 'rgba(29, 34, 43, 0.22)');
  grad.addColorStop(1, 'rgba(29, 34, 43, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
