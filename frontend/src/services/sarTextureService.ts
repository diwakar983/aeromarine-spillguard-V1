/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Generate a high-contrast Sentinel-1 C-Band radar backscatter speckle texture as a Data URL
export function createSyntheticSarTexture(
  width = 512,
  height = 512,
  orientationDeg = 62,
  lengthRatio = 0.5
): string {
  if (typeof document === 'undefined') return '';

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // 1. Fill base dark ocean backscatter background
  ctx.fillStyle = '#0a141e';
  ctx.fillRect(0, 0, width, height);

  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;

  // 2. Generate multi-look SAR speckle noise (Rayleigh/Gamma distributed)
  for (let i = 0; i < data.length; i += 4) {
    const u1 = Math.random();
    const u2 = Math.random();
    // Box-Muller transform for Gaussian speckle
    const z = Math.sqrt(-2.0 * Math.log(u1 + 1e-10)) * Math.cos(2.0 * Math.PI * u2);
    const intensity = Math.min(255, Math.max(10, Math.floor(115 + z * 32)));

    // Subtle blue-slate radar tint
    data[i] = Math.floor(intensity * 0.88);     // R
    data[i + 1] = Math.floor(intensity * 0.98); // G
    data[i + 2] = Math.floor(intensity * 1.05); // B
    data[i + 3] = 255;                          // A
  }
  ctx.putImageData(imgData, 0, 0);

  // 3. Draw dark Bragg wave damping capillary slick path
  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.rotate((orientationDeg * Math.PI) / 180);

  const slickLen = width * lengthRatio;
  const numSegments = 16;
  const path = new Path2D();
  path.moveTo(-slickLen / 2, 0);

  for (let s = 1; s <= numSegments; s++) {
    const t = (s / numSegments - 0.5) * slickLen;
    const wave = Math.sin(s * 0.8) * 8;
    path.lineTo(t, wave);
  }

  ctx.strokeStyle = '#020509';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.filter = 'blur(6px)';
  ctx.stroke(path);

  // Core high-damping black zone
  ctx.lineWidth = 6;
  ctx.filter = 'blur(2px)';
  ctx.stroke(path);

  ctx.restore();

  // 4. Subtle satellite scanlines across the scene
  ctx.fillStyle = 'rgba(6, 182, 212, 0.03)';
  for (let y = 0; y < height; y += 4) {
    ctx.fillRect(0, y, width, 1);
  }

  return canvas.toDataURL('image/png');
}

// Pre-computed fallback textures for each incident
let cachedTextures: Record<string, string> = {};

export function getSarSceneTexture(incidentId: string, customUrl?: string): string {
  if (customUrl && !customUrl.startsWith('http')) {
    // Return relative URL which is now placed in public/
    return customUrl;
  }

  if (cachedTextures[incidentId]) {
    return cachedTextures[incidentId];
  }

  let deg = 62;
  if (incidentId.includes('MALACCA')) deg = 135;
  if (incidentId.includes('MANNAR')) deg = 45;

  const dataUrl = createSyntheticSarTexture(512, 512, deg, 0.55);
  cachedTextures[incidentId] = dataUrl;
  return dataUrl;
}
