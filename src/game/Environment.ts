export interface Platform {
  x: number;
  y: number;
  w: number;
  h: number;
  style: 'stone' | 'wood' | 'brass';
}

export class Environment {
  readonly platforms: Platform[];
  private time = 0;

  constructor(private readonly width: number, private readonly height: number) {
    this.platforms = [
      // Lower manuscript floor ledge
      { x: 78, y: height - 74, w: width - 156, h: 22, style: 'stone' },
      // Left folio shelf
      { x: 120, y: 340, w: 190, h: 16, style: 'wood' },
      // Center-upper brass dais
      { x: 375, y: 268, w: 210, h: 16, style: 'brass' },
      // Right archive ledge
      { x: 650, y: 340, w: 190, h: 16, style: 'wood' },
      // High upper-left study ledge
      { x: 195, y: 185, w: 140, h: 14, style: 'stone' },
      // High upper-right study ledge
      { x: 625, y: 185, w: 140, h: 14, style: 'stone' }
    ];
  }

  update(dt: number): void {
    this.time += dt;
  }

  render(ctx: CanvasRenderingContext2D, waterRatio = 1, level = 1): void {
    // 1. Subtle drifting gold/ember dust motes behind platforms
    this.renderDustMotes(ctx, level >= 2);

    // 2. High-pressure finale ambient vignette on Folio II+
    if (level >= 2) {
      const pulse = 0.08 + 0.04 * Math.sin(this.time * 3.6);
      const grad = ctx.createRadialGradient(
        this.width / 2,
        this.height / 2,
        this.height * 0.25,
        this.width / 2,
        this.height / 2,
        this.width * 0.62
      );
      grad.addColorStop(0, 'rgba(138, 46, 36, 0)');
      grad.addColorStop(1, `rgba(120, 32, 22, ${pulse.toFixed(3)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    // 2. Decorative stone pillar arches flanking the scene
    this.renderArchColumn(ctx, 92, 92, this.height - 166);
    this.renderArchColumn(ctx, this.width - 114, 92, this.height - 166);

    // 3. Platforms
    for (const p of this.platforms) {
      this.renderPlatform(ctx, p);
    }

    // 4. Environment props
    this.renderClepsydra(ctx, this.width / 2, 268, waterRatio);
    this.renderBookStack(ctx, 165, 340, ['#7e2d24', '#2f3d56', '#5a4326']);
    this.renderBookStack(ctx, 765, 340, ['#2f3d56', '#6b3b24']);
    this.renderInkwell(ctx, 250, 340);
    this.renderCandle(ctx, 138, 185);
    this.renderCandle(ctx, 822, 185);
    this.renderCandle(ctx, 224, this.height - 74);
    this.renderCandle(ctx, this.width - 224, this.height - 74);
  }

  private renderDustMotes(ctx: CanvasRenderingContext2D, highPressure = false): void {
    ctx.save();
    const speedMult = highPressure ? 2.1 : 1;
    for (let i = 0; i < 18; i++) {
      const seed = i * 137.5;
      const x = 110 + ((seed * 3.1 + this.time * (6 + (i % 5) * 2) * speedMult) % (this.width - 220));
      const y = 90 + ((seed * 1.7 + Math.sin(this.time * 0.7 * speedMult + i) * 18) % (this.height - 180));
      const alpha = 0.16 + 0.14 * Math.sin(this.time * 1.8 * speedMult + i);
      ctx.fillStyle = highPressure
        ? `rgba(206, 108, 48, ${alpha.toFixed(3)})`
        : `rgba(186, 138, 52, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, y, 1.5 + (i % 2), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private renderArchColumn(ctx: CanvasRenderingContext2D, x: number, y: number, h: number): void {
    ctx.save();
    ctx.fillStyle = 'rgba(138, 108, 72, 0.18)';
    ctx.strokeStyle = 'rgba(84, 56, 28, 0.34)';
    ctx.lineWidth = 1.2;
    ctx.fillRect(x, y, 22, h);
    ctx.strokeRect(x, y, 22, h);

    // Fluting lines
    ctx.strokeStyle = 'rgba(84, 56, 28, 0.18)';
    ctx.beginPath();
    ctx.moveTo(x + 7, y + 6);
    ctx.lineTo(x + 7, y + h - 6);
    ctx.moveTo(x + 15, y + 6);
    ctx.lineTo(x + 15, y + h - 6);
    ctx.stroke();

    // Capital & base
    ctx.fillStyle = 'rgba(168, 134, 82, 0.28)';
    ctx.fillRect(x - 4, y - 6, 30, 8);
    ctx.fillRect(x - 4, y + h - 2, 30, 8);
    ctx.restore();
  }

  private renderPlatform(ctx: CanvasRenderingContext2D, p: Platform): void {
    ctx.save();

    // Soft cast shadow underneath
    ctx.fillStyle = 'rgba(58, 36, 16, 0.2)';
    ctx.fillRect(p.x + 4, p.y + p.h, p.w - 4, 5);

    if (p.style === 'stone') {
      const grad = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
      grad.addColorStop(0, '#c8b38f');
      grad.addColorStop(1, '#8c7250');
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#3b2412';
      ctx.lineWidth = 1.8;
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.strokeRect(p.x, p.y, p.w, p.h);

      // Subtle masonry seams
      ctx.strokeStyle = 'rgba(59, 36, 18, 0.28)';
      ctx.lineWidth = 1;
      for (let bx = p.x + 48; bx < p.x + p.w - 20; bx += 48) {
        ctx.beginPath();
        ctx.moveTo(bx, p.y + 1);
        ctx.lineTo(bx, p.y + p.h - 1);
        ctx.stroke();
      }
    } else if (p.style === 'wood') {
      const grad = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
      grad.addColorStop(0, '#9c6c3e');
      grad.addColorStop(1, '#684323');
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#2b1a0e';
      ctx.lineWidth = 1.8;
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.strokeRect(p.x, p.y, p.w, p.h);

      // Brass edge caps
      ctx.fillStyle = '#c89b45';
      ctx.fillRect(p.x + 2, p.y + 2, 6, p.h - 4);
      ctx.fillRect(p.x + p.w - 8, p.y + 2, 6, p.h - 4);
    } else {
      // Brass dais
      const grad = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
      grad.addColorStop(0, '#d8ae58');
      grad.addColorStop(1, '#946b28');
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#2b1a0e';
      ctx.lineWidth = 1.8;
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.strokeRect(p.x, p.y, p.w, p.h);

      // Rivets
      ctx.fillStyle = '#3b2412';
      for (let rx = p.x + 14; rx <= p.x + p.w - 14; rx += 36) {
        ctx.beginPath();
        ctx.arc(rx, p.y + p.h / 2, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Highlight top edge
    ctx.strokeStyle = 'rgba(255, 244, 214, 0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(p.x + 2, p.y + 1.5);
    ctx.lineTo(p.x + p.w - 2, p.y + 1.5);
    ctx.stroke();

    ctx.restore();
  }

  private renderClepsydra(
    ctx: CanvasRenderingContext2D,
    x: number,
    baseY: number,
    waterRatio: number
  ): void {
    const ratio = Math.max(0, Math.min(1, waterRatio));
    const isLow = ratio < 0.25;
    ctx.save();
    ctx.translate(x, baseY);

    // Pedestal base
    ctx.fillStyle = '#b48739';
    ctx.strokeStyle = '#2b1a0e';
    ctx.lineWidth = 1.6;
    ctx.fillRect(-26, -8, 52, 8);
    ctx.strokeRect(-26, -8, 52, 8);

    // Brass pillars
    ctx.fillStyle = '#cfa14b';
    ctx.fillRect(-20, -64, 5, 56);
    ctx.strokeRect(-20, -64, 5, 56);
    ctx.fillRect(15, -64, 5, 56);
    ctx.strokeRect(15, -64, 5, 56);

    // Top rim
    ctx.fillRect(-24, -68, 48, 6);
    ctx.strokeRect(-24, -68, 48, 6);

    // Glass vessels
    ctx.fillStyle = 'rgba(182, 214, 224, 0.35)';
    ctx.strokeStyle = 'rgba(59, 36, 18, 0.72)';
    ctx.lineWidth = 1.4;

    // Upper bowl
    ctx.beginPath();
    ctx.moveTo(-14, -62);
    ctx.quadraticCurveTo(-13, -38, 0, -34);
    ctx.quadraticCurveTo(13, -38, 14, -62);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Lower bowl
    ctx.beginPath();
    ctx.moveTo(-14, -8);
    ctx.quadraticCurveTo(-13, -28, 0, -32);
    ctx.quadraticCurveTo(13, -28, 14, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Water levels matched directly to the WaterMeter ratio
    const upperLevel = ratio;
    const lowerLevel = 1 - ratio;

    // Upper water (drains as time passes)
    if (upperLevel > 0.02) {
      ctx.fillStyle = isLow ? 'rgba(186, 78, 44, 0.72)' : 'rgba(64, 134, 168, 0.68)';
      ctx.beginPath();
      ctx.moveTo(-11 * upperLevel, -35 - 22 * upperLevel);
      ctx.lineTo(11 * upperLevel, -35 - 22 * upperLevel);
      ctx.quadraticCurveTo(7 * upperLevel, -37, 0, -35);
      ctx.quadraticCurveTo(-7 * upperLevel, -37, -11 * upperLevel, -35 - 22 * upperLevel);
      ctx.closePath();
      ctx.fill();
    }

    // Lower water (fills as upper bowl drains)
    if (lowerLevel > 0.02) {
      ctx.fillStyle = isLow ? 'rgba(148, 56, 36, 0.74)' : 'rgba(56, 118, 152, 0.72)';
      ctx.fillRect(-10, -9 - 18 * lowerLevel, 20, 18 * lowerLevel);
    }

    // Animated falling water drip while water remains
    if (ratio > 0) {
      const dripY = -33 + ((this.time * 38) % 20);
      ctx.fillStyle = isLow ? 'rgba(200, 92, 52, 0.9)' : 'rgba(92, 168, 202, 0.9)';
      ctx.beginPath();
      ctx.arc(0, dripY, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private renderBookStack(
    ctx: CanvasRenderingContext2D,
    x: number,
    baseY: number,
    colors: string[]
  ): void {
    ctx.save();
    let y = baseY;
    colors.forEach((color, idx) => {
      const w = 36 - idx * 4;
      const h = 9;
      y -= h;
      ctx.fillStyle = color;
      ctx.strokeStyle = '#2b1a0e';
      ctx.lineWidth = 1.2;
      ctx.fillRect(x - w / 2, y, w, h);
      ctx.strokeRect(x - w / 2, y, w, h);

      // Gold spine band
      ctx.fillStyle = '#c89b45';
      ctx.fillRect(x - w / 2 + 5, y + 1, 3, h - 2);
      ctx.fillRect(x + w / 2 - 8, y + 1, 3, h - 2);
    });
    ctx.restore();
  }

  private renderInkwell(ctx: CanvasRenderingContext2D, x: number, baseY: number): void {
    ctx.save();
    ctx.translate(x, baseY);

    // Quill feather
    ctx.strokeStyle = '#f5ecd4';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(2, -10);
    ctx.quadraticCurveTo(10, -24, 16, -34);
    ctx.stroke();

    ctx.strokeStyle = '#3b2412';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(2, -10);
    ctx.quadraticCurveTo(10, -24, 16, -34);
    ctx.stroke();

    // Bottle
    ctx.fillStyle = '#2a221c';
    ctx.strokeStyle = '#140e09';
    ctx.lineWidth = 1.2;
    ctx.fillRect(-7, -12, 14, 12);
    ctx.strokeRect(-7, -12, 14, 12);
    ctx.fillStyle = '#c89b45';
    ctx.fillRect(-4, -15, 8, 3);
    ctx.restore();
  }

  private renderCandle(ctx: CanvasRenderingContext2D, x: number, baseY: number): void {
    ctx.save();
    ctx.translate(x, baseY);

    const flicker = Math.sin(this.time * 11 + x * 0.2) * 1.4;

    // Warm halo glow
    const glow = ctx.createRadialGradient(0, -26, 2, 0, -26, 30 + flicker * 2);
    glow.addColorStop(0, 'rgba(246, 198, 92, 0.36)');
    glow.addColorStop(1, 'rgba(246, 198, 92, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -26, 30 + flicker * 2, 0, Math.PI * 2);
    ctx.fill();

    // Brass saucer
    ctx.fillStyle = '#b48739';
    ctx.strokeStyle = '#2b1a0e';
    ctx.lineWidth = 1.1;
    ctx.fillRect(-8, -4, 16, 4);
    ctx.strokeRect(-8, -4, 16, 4);

    // Wax body
    ctx.fillStyle = '#f3e5c3';
    ctx.fillRect(-4, -20, 8, 16);
    ctx.strokeRect(-4, -20, 8, 16);

    // Flame
    ctx.fillStyle = '#f5a623';
    ctx.beginPath();
    ctx.moveTo(-3.2, -21);
    ctx.quadraticCurveTo(flicker * 0.4, -32, 3.2, -21);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fff5cc';
    ctx.beginPath();
    ctx.arc(0, -23, 1.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
