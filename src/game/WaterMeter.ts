export class WaterMeter {
  private water = 1; // 0..1
  private level = 1;
  private elapsed = 0;
  private durationSeconds = 45;

  getLevel(): number {
    return this.level;
  }

  getWaterRatio(): number {
    return this.water;
  }

  getElapsedSeconds(): number {
    return this.elapsed;
  }

  isEmpty(): boolean {
    return this.water <= 0;
  }

  addWater(amount: number): void {
    this.water = Math.min(1, this.water + amount);
  }

  advanceLevel(): void {
    this.level += 1;
    this.water = 1;
    this.elapsed = 0;
  }

  reset(level = 1): void {
    this.level = level;
    this.water = 1;
    this.elapsed = 0;
  }

  setDuration(seconds: number): void {
    this.durationSeconds = Math.max(10, seconds);
    this.water = 1;
    this.elapsed = 0;
  }

  getDuration(): number {
    return this.durationSeconds;
  }

  update(dt: number, active: boolean): void {
    if (!active) return;
    this.elapsed += dt;
    const baseRate = 1 / this.durationSeconds;
    const rate = this.level >= 2 ? baseRate * 1.4 : baseRate;
    this.water = Math.max(0, this.water - rate * dt);
  }

  render(ctx: CanvasRenderingContext2D): void {
    const x = 92;
    const y = 66;
    const barW = 148;
    const barH = 12;

    ctx.save();

    // Label
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = '#5c3b1e';
    ctx.font = 'bold 12px Georgia, serif';
    ctx.fillText(`Folio ${toRoman(this.level)}`, x, y - 4);

    // Timer text
    ctx.textAlign = 'right';
    ctx.fillStyle = '#7e5832';
    ctx.font = 'italic 11px Georgia, serif';
    ctx.fillText(`${this.elapsed.toFixed(1)}s`, x + barW, y - 4);

    // Glass tube frame
    ctx.fillStyle = 'rgba(244, 232, 200, 0.72)';
    ctx.strokeStyle = '#3b2412';
    ctx.lineWidth = 1.5;
    ctx.fillRect(x, y, barW, barH);

    // Cerulean water fill (shifts warmer amber when low)
    const fillW = Math.max(0, (barW - 4) * this.water);
    if (fillW > 0) {
      const grad = ctx.createLinearGradient(x, y, x, y + barH);
      if (this.water < 0.25) {
        grad.addColorStop(0, '#c86432');
        grad.addColorStop(1, '#8b2f24');
      } else {
        grad.addColorStop(0, '#6db0cc');
        grad.addColorStop(1, '#3b7496');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(x + 2, y + 2, fillW, barH - 4);

      // Subtle top sheen
      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.fillRect(x + 2, y + 2, fillW, 2.5);
    }

    // Outer tube border & brass end caps
    ctx.strokeRect(x, y, barW, barH);
    ctx.fillStyle = '#c89b45';
    ctx.fillRect(x - 3, y - 1, 4, barH + 2);
    ctx.fillRect(x + barW - 1, y - 1, 4, barH + 2);
    ctx.strokeRect(x - 3, y - 1, 4, barH + 2);
    ctx.strokeRect(x + barW - 1, y - 1, 4, barH + 2);

    // Tiny animated water drip from the right cap
    if (this.water > 0) {
      const dripOffset = (this.elapsed * 26) % 14;
      ctx.fillStyle = this.water < 0.25 ? 'rgba(180, 68, 42, 0.78)' : 'rgba(72, 148, 184, 0.8)';
      ctx.beginPath();
      ctx.arc(x + barW + 1, y + barH + 2 + dripOffset, 1.7, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

function toRoman(num: number): string {
  const map: [number, string][] = [
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I']
  ];
  let n = Math.max(1, num);
  let out = '';
  for (const [val, sym] of map) {
    while (n >= val) {
      out += sym;
      n -= val;
    }
  }
  return out;
}
