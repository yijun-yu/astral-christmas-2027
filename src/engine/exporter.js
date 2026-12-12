import { RARITY_META } from '../data/cards.js';

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function wrapText(ctx, text, maxWidth) {
  const chars = Array.from(text);
  const lines = [];
  let line = '';
  for (const ch of chars) {
    const test = line + ch;
    if (ctx.measureText(test).width > maxWidth && line.length > 0) {
      lines.push(line);
      line = ch;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * Generates a crisp 1080x1680 luxury collector PNG poster of the classmate's 2027 Fate Card
 * directly on an offscreen Canvas 2D — zero external dependencies, instant download!
 */
export async function exportFortuneCardPNG({ member, card, classTitle }) {
  const W = 1080;
  const H = 1680;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const meta = RARITY_META[card.rarity] || RARITY_META.gold;
  const accent = meta.accentHex;

  // 1) Deep luxury background gradient
  const bg = ctx.createLinearGradient(0, 0, W, H);
  if (card.rarity === 'purple') {
    bg.addColorStop(0, '#0a0718');
    bg.addColorStop(0.55, '#150d2b');
    bg.addColorStop(1, '#090612');
  } else if (card.rarity === 'teacher') {
    bg.addColorStop(0, '#140b1d');
    bg.addColorStop(0.5, '#1f1326');
    bg.addColorStop(1, '#0c0916');
  } else if (card.rarity === 'prank') {
    bg.addColorStop(0, '#140b0e');
    bg.addColorStop(0.5, '#1e1214');
    bg.addColorStop(1, '#0b080a');
  } else {
    bg.addColorStop(0, '#070b18');
    bg.addColorStop(0.55, '#10182e');
    bg.addColorStop(1, '#070a14');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // 2) Subtle starry ambient glow behind artwork
  const radGlow = ctx.createRadialGradient(W / 2, 460, 40, W / 2, 460, 560);
  radGlow.addColorStop(0, meta.glowHex);
  radGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = radGlow;
  ctx.fillRect(0, 0, W, 1000);

  // 3) Outer double gold hairline frame
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 2;
  ctx.strokeRect(32, 32, W - 64, H - 64);
  ctx.globalAlpha = 0.22;
  ctx.lineWidth = 1;
  ctx.strokeRect(46, 46, W - 92, H - 92);
  ctx.globalAlpha = 1;

  // 4) Top brand bar
  ctx.fillStyle = accent;
  ctx.font = '600 24px "Cinzel", Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('ASTRAL EVE · 2027 ORACLE', 74, 96);

  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.68)';
  ctx.font = '500 22px "Noto Sans SC", sans-serif';
  ctx.fillText(classTitle || '星穹圣树 · 班会祈愿台', W - 74, 96);

  // 5) Bespoke Light-Cone Artwork Card Window
  const artX = 110;
  const artY = 132;
  const artW = W - 220;
  const artH = 740;

  ctx.save();
  ctx.beginPath();
  ctx.rect(artX, artY, artW, artH);
  ctx.clip();

  try {
    const img = await loadImage(card.art);
    // Cover-crop cleanly
    const imgRatio = img.width / img.height;
    const boxRatio = artW / artH;
    let drawW = artW;
    let drawH = artH;
    let offsetX = artX;
    let offsetY = artY;
    if (imgRatio > boxRatio) {
      drawW = artH * imgRatio;
      offsetX = artX - (drawW - artW) / 2;
    } else {
      drawH = artW / imgRatio;
      offsetY = artY - (drawH - artH) / 2;
    }
    ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
  } catch {
    ctx.fillStyle = '#151c33';
    ctx.fillRect(artX, artY, artW, artH);
  }

  // Bottom vignette inside artwork for legibility
  const artFade = ctx.createLinearGradient(0, artY + artH - 250, 0, artY + artH);
  artFade.addColorStop(0, 'rgba(6,9,20,0)');
  artFade.addColorStop(1, 'rgba(6,9,20,0.92)');
  ctx.fillStyle = artFade;
  ctx.fillRect(artX, artY + artH - 250, artW, 250);
  ctx.restore();

  // Artwork inner gold border
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(artX, artY, artW, artH);

  // Rarity & Path pill overlaid at bottom of artwork
  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.font = '700 32px "Cinzel", serif';
  ctx.fillText(meta.starsText, W / 2, artY + artH - 110);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 54px "Noto Serif SC", serif';
  ctx.fillText(`《${card.title}》`, W / 2, artY + artH - 42);

  // 6) Recipient Nameplate
  const plateY = artY + artH + 62;
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '600 22px "Cinzel", serif';
  ctx.fillText(`${card.pathEn}  ·  ${card.pathCn}`, W / 2, plateY);

  ctx.fillStyle = accent;
  ctx.font = '700 42px "Noto Serif SC", serif';
  ctx.fillText(`致 · ${member.name}`, W / 2, plateY + 62);

  ctx.fillStyle = 'rgba(240,244,255,0.82)';
  ctx.font = 'italic 26px "Noto Serif SC", serif';
  ctx.fillText(card.hook, W / 2, plateY + 114);

  // 7) 4-Stat Gauges (2x2 Grid)
  const statStartY = plateY + 158;
  const colW = 420;
  card.stats.forEach((st, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const sx = 96 + col * 468;
    const sy = statStartY + row * 72;

    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(235,240,255,0.85)';
    ctx.font = '500 24px "Noto Sans SC", sans-serif';
    ctx.fillText(st.name, sx, sy);

    ctx.textAlign = 'right';
    ctx.fillStyle = accent;
    ctx.font = '700 24px "Cinzel", serif';
    ctx.fillText(`${st.value}%`, sx + colW, sy);

    // Bar track
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(sx, sy + 14, colW, 10);
    // Bar fill
    const barGrad = ctx.createLinearGradient(sx, 0, sx + colW, 0);
    barGrad.addColorStop(0, accent);
    barGrad.addColorStop(1, '#ffffff');
    ctx.fillStyle = barGrad;
    ctx.fillRect(sx, sy + 14, (colW * st.value) / 100, 10);
  });

  // 8) Oracle Box
  const oracleY = statStartY + 162;
  ctx.fillStyle = 'rgba(255,255,255,0.045)';
  ctx.fillRect(88, oracleY, W - 176, 210);
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1;
  ctx.strokeRect(88, oracleY, W - 176, 210);

  ctx.textAlign = 'left';
  ctx.fillStyle = accent;
  ctx.font = '600 22px "Noto Sans SC", sans-serif';
  ctx.fillText('✦ 2027 星谕启示', 118, oracleY + 42);

  ctx.fillStyle = 'rgba(244,247,255,0.92)';
  ctx.font = '400 25px "Noto Sans SC", sans-serif';
  const lines = wrapText(ctx, card.oracle, W - 236);
  lines.slice(0, 4).forEach((ln, idx) => {
    ctx.fillText(ln, 118, oracleY + 86 + idx * 38);
  });

  // 9) Do & Don't Footer
  const almanacY = oracleY + 252;
  ctx.fillStyle = '#8ef0c6';
  ctx.font = '600 23px "Noto Sans SC", sans-serif';
  ctx.fillText(`【宜】 ${card.doText}`, 96, almanacY);

  ctx.fillStyle = '#ff9eab';
  ctx.fillText(`【忌】 ${card.dontText}`, 96, almanacY + 44);

  // Subtle footer signature
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.38)';
  ctx.font = '500 18px "Cinzel", serif';
  ctx.fillText('✦ ILLUMINATED ON THE CLASS ASTRAL CHRISTMAS TREE · WINTER 2026 → 2027 ✦', W / 2, H - 64);

  // Trigger download
  const link = document.createElement('a');
  link.download = `2027星愿卡_${member.name}_${card.title}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
