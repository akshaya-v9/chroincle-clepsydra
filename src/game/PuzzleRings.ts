import type { Input } from './Input';

export class PuzzleRings {
  private readonly cx: number;
  private readonly cy: number;
  private outerAngle = Math.PI * 0.5; // Starts misaligned (90° off)
  private innerAngle = Math.PI;       // Starts misaligned (180° off)
  private outerTarget = Math.PI * 0.5;
  private innerTarget = Math.PI;
  private aligned = false;
  private pulse = 0;

  private readonly step = Math.PI / 4; // 45° increments

  constructor(cx: number, cy: number) {
    this.cx = cx;
    this.cy = cy;
  }

  isAligned(): boolean {
    return this.aligned;
  }

  reset(): void {
    this.outerAngle = Math.PI * 0.5;
    this.innerAngle = Math.PI;
    this.outerTarget = Math.PI * 0.5;
    this.innerTarget = Math.PI;
    this.aligned = false;
    this.pulse = 0;
  }

  /** Returns true on the frame the rings first lock into alignment. */
  update(dt: number, input: Input): boolean {
    this.pulse += dt;

    if (!this.aligned) {
      if (input.wasPressed('KeyQ')) {
        this.outerTarget += this.step;
      }
      if (input.wasPressed('KeyE')) {
        this.innerTarget -= this.step;
      }
    }

    // Smooth angular easing
    this.outerAngle += (this.outerTarget - this.outerAngle) * Math.min(1, dt * 12);
    this.innerAngle += (this.innerTarget - this.innerAngle) * Math.min(1, dt * 12);

    if (!this.aligned && this.isAngleAligned(this.outerTarget) && this.isAngleAligned(this.innerTarget)) {
      this.aligned = true;
      return true;
    }

    return false;
  }

  private isAngleAligned(angle: number): boolean {
    const norm = ((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    return norm < 0.08 || norm > Math.PI * 2 - 0.08;
  }

  render(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.translate(this.cx, this.cy);

    // Subtle 12 o'clock target notch
    ctx.fillStyle = this.aligned ? '#d4a64a' : 'rgba(138, 46, 36, 0.72)';
    ctx.beginPath();
    ctx.moveTo(0, -68);
    ctx.lineTo(-5, -77);
    ctx.lineTo(5, -77);
    ctx.closePath();
    ctx.fill();

    // Outer ring
    this.renderRing(ctx, 62, 7, this.outerAngle, this.aligned, false);

    // Inner ring
    this.renderRing(ctx, 46, 5.5, this.innerAngle, this.aligned, true);

    // Diegetic alignment hint
    if (!this.aligned) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = 'rgba(72, 46, 22, 0.62)';
      ctx.font = 'italic 11px Georgia, serif';
      ctx.fillText('Q / E to align rings', 0, 74);
    }

    ctx.restore();
  }

  private renderRing(
    ctx: CanvasRenderingContext2D,
    radius: number,
    thickness: number,
    angle: number,
    aligned: boolean,
    inner: boolean
  ): void {
    ctx.save();
    ctx.rotate(angle);

    // Ring track
    ctx.strokeStyle = aligned
      ? `rgba(218, 174, 72, ${(0.55 + 0.18 * Math.sin(this.pulse * 4)).toFixed(3)})`
      : inner
        ? 'rgba(116, 82, 42, 0.42)'
        : 'rgba(72, 46, 22, 0.45)';
    ctx.lineWidth = thickness;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Subtle engraved tick marks every 45°
    ctx.strokeStyle = 'rgba(244, 231, 197, 0.45)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (radius - thickness * 0.4), Math.sin(a) * (radius - thickness * 0.4));
      ctx.lineTo(Math.cos(a) * (radius + thickness * 0.4), Math.sin(a) * (radius + thickness * 0.4));
      ctx.stroke();
    }

    // Key marker diamond at 12 o'clock on the ring
    ctx.fillStyle = aligned ? '#6db0cc' : '#8b2f24';
    ctx.strokeStyle = '#d4a64a';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -radius - 6);
    ctx.lineTo(5, -radius);
    ctx.lineTo(0, -radius + 6);
    ctx.lineTo(-5, -radius);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }
}
