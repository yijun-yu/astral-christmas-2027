/**
 * Cinema-grade Space Snapshot & Commemorative Postcard PNG Exporter (Batch 5).
 * Captures the pure, zero-UI live WebGL frame straight from the Three.js EffectComposer
 * and optionally composites an ultra-clean IMAX aerospace caption bar (Captain, Nearest Wonder, Speed, Worlds).
 */
export async function exportSpaceSnapshotPNG({
  rawDataUrl,
  classTitle = '流浪星海圣诞树 · 2027',
  captainName = '自由试飞员',
  difficultyLabel = '真实模式',
  nearestLandmark = '深空星海 · DEEP SPACE',
  speedKmS = 0,
  worldsCount = 0,
  totalWorlds = 13,
  isShannonFinale = false,
  pureWallpaper = false,
}) {
  if (!rawDataUrl) throw new Error('Empty WebGL snapshot');

  const safeCaptain = (captainName || 'SHANNON').replace(/[\\/:*?"<>|]/g, '');
  const stamp = new Date().toISOString().slice(11, 19).replace(/:/g, '');

  if (pureWallpaper) {
    const a = document.createElement('a');
    a.href = rawDataUrl;
    a.download = isShannonFinale
      ? `SHANNON_2027_纯享星海_${stamp}.png`
      : `流浪星海_纯享原画_${stamp}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    return a.download;
  }

  // Load live WebGL frame into an Image to composite cinema postcard typography
  const img = await new Promise((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = reject;
    el.src = rawDataUrl;
  });

  // Output crisp 1920x1080 16:9 IMAX cover-fit postcard
  const W = 1920;
  const H = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#030610';
  ctx.fillRect(0, 0, W, H);

  // Center-crop / cover-fit the live WebGL frame cleanly into 16:9
  const srcRatio = img.width / Math.max(1, img.height);
  const dstRatio = W / H;
  let drawW = W;
  let drawH = H;
  let drawX = 0;
  let drawY = 0;
  if (srcRatio > dstRatio) {
    drawH = H;
    drawW = H * srcRatio;
    drawX = (W - drawW) * 0.5;
  } else {
    drawW = W;
    drawH = W / srcRatio;
    drawY = (H - drawH) * 0.5;
  }
  ctx.drawImage(img, drawX, drawY, drawW, drawH);

  // Restrained bottom cinema fade so white/gold editorial typography pops cleanly over bright planets!
  const grad = ctx.createLinearGradient(0, H * 0.78, 0, H);
  grad.addColorStop(0.0, 'rgba(3, 6, 16, 0)');
  grad.addColorStop(0.55, 'rgba(3, 6, 16, 0.58)');
  grad.addColorStop(1.0, 'rgba(3, 6, 16, 0.90)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, H * 0.78, W, H * 0.22);

  // Subtle corner frame hairlines (museum poster restraint)
  const padX = 68;
  const lineY = H - 122;
  ctx.strokeStyle = 'rgba(232, 201, 130, 0.42)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padX, lineY);
  ctx.lineTo(W - padX, lineY);
  ctx.stroke();

  // Left block: Mission Kicker + Captain Name
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#e8c982';
  ctx.font = '700 18px "Cinzel", Georgia, serif';
  ctx.fillText(
    isShannonFinale ? 'SHANNON CONSTELLATION · GRAND FINALE 2027' : 'SHANNON ARK · 2027 DEEP-SPACE EXPEDITION',
    padX,
    lineY + 34
  );

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 34px "Noto Serif SC", "Songti SC", Georgia, serif';
  const heroLeft = isShannonFinale ? `${classTitle} · 42星永恒纪念` : `舰长 · ${captainName}`;
  ctx.fillText(heroLeft, padX, lineY + 80);

  // Right block: Current Celestial Wonder + Telemetry Strip
  ctx.textAlign = 'right';
  ctx.fillStyle = '#7ee8fa';
  ctx.font = '600 24px "Noto Sans SC", sans-serif';
  const landmarkLine = isShannonFinale ? '✦ 星海彼岸圣域 · 3D SHANNON' : `✦ ${nearestLandmark}`;
  ctx.fillText(landmarkLine, W - padX, lineY + 42);

  ctx.fillStyle = 'rgba(226, 234, 250, 0.78)';
  ctx.font = '500 18px "JetBrains Mono", "Noto Sans SC", monospace';
  const subRight = isShannonFinale
    ? `${classTitle} · 2027`
    : `${difficultyLabel}  ·  星域 ${worldsCount}/${totalWorlds}  ·  ${Math.round(speedKmS).toLocaleString()} km/s  ·  ${classTitle}`;
  ctx.fillText(subRight, W - padX, lineY + 78);

  const outUrl = canvas.toDataURL('image/png');
  const fileName = isShannonFinale
    ? `SHANNON_2027_终章纪念_${stamp}.png`
    : `流浪星海_${safeCaptain}_${stamp}.png`;

  const a = document.createElement('a');
  a.href = outUrl;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  return fileName;
}
