interface FloatingNotice {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export class Feedback {
  private notices: FloatingNotice[] = [];

  spawn(x: number, y: number, text: string, color = '#3b2412', duration = 1.25): void {
    this.notices.push({
      x,
      y,
      text,
      color,
      life: duration,
      maxLife: duration
    });
  }

  reset(): void {
    this.notices = [];
  }

  update(dt: number): void {
    for (let i = this.notices.length - 1; i >= 0; i--) {
      const n = this.notices[i];
      n.life -= dt;
      if (n.life <= 0) {
        this.notices.splice(i, 1);
        continue;
      }
      n.y -= 28 * dt;
    }
  }

  render(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 14px Georgia, serif';

    for (const n of this.notices) {
      const alpha = Math.max(0, n.life / n.maxLife);
      ctx.globalAlpha = Math.min(1, alpha * 1.35);

      // Subtle parchment halo for crisp legibility
      ctx.strokeStyle = 'rgba(244, 231, 197, 0.9)';
      ctx.lineWidth = 3;
      ctx.strokeText(n.text, n.x, n.y);

      ctx.fillStyle = n.color;
      ctx.fillText(n.text, n.x, n.y);
    }

    ctx.restore();
  }
}
