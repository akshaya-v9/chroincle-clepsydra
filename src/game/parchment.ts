/**
 * Procedural ancient parchment and illuminated manuscript backdrop generator.
 * Pre-renders to an offscreen canvas once so per-frame drawing stays fast.
 */

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function drawCornerFlourish(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dx: number,
  dy: number
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dx, dy);

  ctx.strokeStyle = 'rgba(138, 102, 46, 0.72)';
  ctx.fillStyle = 'rgba(164, 121, 52, 0.65)';
  ctx.lineWidth = 1.4;

  // Inner L-bracket
  ctx.beginPath();
  ctx.moveTo(0, 26);
  ctx.lineTo(0, 6);
  ctx.quadraticCurveTo(0, 0, 6, 0);
  ctx.lineTo(26, 0);
  ctx.stroke();

  // Corner diamond medallion
  ctx.beginPath();
  ctx.moveTo(8, 2);
  ctx.lineTo(14, 8);
  ctx.lineTo(8, 14);
  ctx.lineTo(2, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Subtle decorative dots
  ctx.fillStyle = 'rgba(120, 48, 36, 0.55)';
  ctx.beginPath();
  ctx.arc(20, 6, 1.8, 0, Math.PI * 2);
  ctx.arc(6, 20, 1.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function createParchmentCanvas(width: number, height: number): HTMLCanvasElement {
  const off = document.createElement('canvas');
  off.width = width;
  off.height = height;
  const ctx = off.getContext('2d');
  if (!ctx) return off;

  const rand = seededRandom(1452);

  // 1. Base aged vellum gradient
  const baseGrad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.45,
    Math.min(width, height) * 0.08,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.72
  );
  baseGrad.addColorStop(0, '#f4e7c5');
  baseGrad.addColorStop(0.55, '#e6cf9e');
  baseGrad.addColorStop(0.85, '#cfa972');
  baseGrad.addColorStop(1, '#9d7444');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, width, height);

  // 2. Soft aged stain blooms
  for (let i = 0; i < 16; i++) {
    const cx = rand() * width;
    const cy = rand() * height;
    const r = 40 + rand() * 140;
    const bloom = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    const alpha = 0.04 + rand() * 0.06;
    bloom.addColorStop(0, `rgba(120, 78, 32, ${alpha.toFixed(3)})`);
    bloom.addColorStop(1, 'rgba(120, 78, 32, 0)');
    ctx.fillStyle = bloom;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Fine paper grain and speckles
  for (let i = 0; i < 1800; i++) {
    const px = rand() * width;
    const py = rand() * height;
    const size = 0.8 + rand() * 1.6;
    const dark = rand() > 0.35;
    ctx.fillStyle = dark
      ? `rgba(92, 62, 30, ${(0.03 + rand() * 0.07).toFixed(3)})`
      : `rgba(255, 248, 226, ${(0.05 + rand() * 0.08).toFixed(3)})`;
    ctx.fillRect(px, py, size, size);
  }

  // 4. Subtle horizontal vellum fibers
  ctx.lineWidth = 0.6;
  for (let i = 0; i < 90; i++) {
    const x1 = rand() * width;
    const y1 = rand() * height;
    const len = 18 + rand() * 65;
    ctx.strokeStyle = `rgba(110, 78, 42, ${(0.03 + rand() * 0.05).toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 + len, y1 + (rand() - 0.5) * 3);
    ctx.stroke();
  }

  // 5. Faint scribe ruling lines and red rubric margin
  const leftMargin = 78;
  const rightMargin = width - 78;
  ctx.strokeStyle = 'rgba(105, 76, 44, 0.09)';
  ctx.lineWidth = 1;
  for (let y = 78; y <= height - 70; y += 30) {
    ctx.beginPath();
    ctx.moveTo(leftMargin, y);
    ctx.lineTo(rightMargin, y);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(142, 46, 36, 0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(leftMargin, 48);
  ctx.lineTo(leftMargin, height - 48);
  ctx.moveTo(rightMargin, 48);
  ctx.lineTo(rightMargin, height - 48);
  ctx.stroke();

  // 6. Double-ruled manuscript border
  ctx.strokeStyle = 'rgba(72, 46, 22, 0.62)';
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, width - 40, height - 40);

  ctx.strokeStyle = 'rgba(150, 108, 42, 0.58)';
  ctx.lineWidth = 1;
  ctx.strokeRect(28, 28, width - 56, height - 56);

  // Corner flourishes
  drawCornerFlourish(ctx, 28, 28, 1, 1);
  drawCornerFlourish(ctx, width - 28, 28, -1, 1);
  drawCornerFlourish(ctx, 28, height - 28, 1, -1);
  drawCornerFlourish(ctx, width - 28, height - 28, -1, -1);

  // 7. Soft burnt-edge vignette
  const edgeGrad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.5,
    Math.min(width, height) * 0.42,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.68
  );
  edgeGrad.addColorStop(0, 'rgba(62, 36, 14, 0)');
  edgeGrad.addColorStop(1, 'rgba(54, 30, 12, 0.36)');
  ctx.fillStyle = edgeGrad;
  ctx.fillRect(0, 0, width, height);

  return off;
}
