import { intersectsAABB } from './Physics';
import type { AABB } from './Physics';

interface Seal {
  x: number;
  y: number;
  numeral: string;
  collected: boolean;
  bobOffset: number;
}

interface SealBurst {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

export class ClepsydraMechanism {
  private readonly seals: Seal[];
  private bursts: SealBurst[] = [];
  private time = 0;

  constructor() {
    this.seals = [
      { x: 215, y: 312, numeral: 'I', collected: false, bobOffset: 0 },
      { x: 745, y: 312, numeral: 'II', collected: false, bobOffset: 1.4 },
      { x: 265, y: 158, numeral: 'III', collected: false, bobOffset: 2.7 },
      { x: 695, y: 158, numeral: 'IV', collected: false, bobOffset: 4.1 }
    ];
  }

  getCollectedCount(): number {
    return this.seals.reduce((acc, s) => acc + (s.collected ? 1 : 0), 0);
  }

  getTotalCount(): number {
    return this.seals.length;
  }

  isUnlocked(): boolean {
    return this.getCollectedCount() === this.seals.length;
  }

  getProgress(): number {
    return this.seals.length === 0 ? 1 : this.getCollectedCount() / this.seals.length;
  }

  reset(): void {
    for (const s of this.seals) s.collected = false;
    this.bursts = [];
  }

  update(dt: number, playerAABB: AABB): boolean {
    this.time += dt;
    let collectedAny = false;

    for (const s of this.seals) {
      if (s.collected) continue;
      const bobY = s.y + Math.sin(this.time * 3 + s.bobOffset) * 4;
      const sealAABB: AABB = { x: s.x - 14, y: bobY - 14, w: 28, h: 28 };

      if (intersectsAABB(playerAABB, sealAABB)) {
        s.collected = true;
        collectedAny = true;
        this.spawnSealBurst(s.x, bobY);
      }
    }

    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.life -= dt;
      if (b.life <= 0) {
        this.bursts.splice(i, 1);
        continue;
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vx *= 0.94;
      b.vy *= 0.94;
    }

    return collectedAny;
  }

  render(ctx: CanvasRenderingContext2D, width: number): void {
    // 1. Render uncollected parchment wax seals
    for (const s of this.seals) {
      if (s.collected) continue;
      const bobY = s.y + Math.sin(this.time * 3 + s.bobOffset) * 4;
      this.renderWaxSeal(ctx, s.x, bobY, s.numeral);
    }

    // 2. Render collection burst particles
    for (const b of this.bursts) {
      const alpha = Math.max(0, b.life / b.maxLife);
      ctx.fillStyle = `rgba(218, 174, 72, ${(alpha * 0.9).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 2.5 + alpha * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Render diegetic mechanism seal pips HUD (top-right inside manuscript margin)
    this.renderSealHUD(ctx, width - 92, 42);

    // 4. Unlocked glow halo over the central Grand Clepsydra
    if (this.isUnlocked()) {
      const pulse = 0.24 + 0.12 * Math.sin(this.time * 4);
      const glow = ctx.createRadialGradient(width / 2, 234, 8, width / 2, 234, 68);
      glow.addColorStop(0, `rgba(92, 182, 218, ${pulse.toFixed(3)})`);
      glow.addColorStop(0.55, `rgba(218, 174, 72, ${(pulse * 0.6).toFixed(3)})`);
      glow.addColorStop(1, 'rgba(218, 174, 72, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(width / 2, 234, 68, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#3b2412';
      ctx.font = 'bold 20px Georgia, serif';
      ctx.fillText('Chronicle Unsealed', width / 2, 128);
      ctx.fillStyle = '#7e2d24';
      ctx.font = 'italic 13px Georgia, serif';
      ctx.fillText('Press R to reset the seals', width / 2, 150);
      ctx.restore();
    }
  }

  private renderWaxSeal(ctx: CanvasRenderingContext2D, x: number, y: number, numeral: string): void {
    ctx.save();
    ctx.translate(x, y);

    const glowAlpha = 0.2 + 0.12 * Math.sin(this.time * 4 + x);
    ctx.fillStyle = `rgba(218, 174, 72, ${glowAlpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();

    // Outer scalloped wax ring
    ctx.fillStyle = '#8b2f24';
    ctx.strokeStyle = '#3b1812';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner gold stamp ring
    ctx.strokeStyle = '#d4a64a';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, 9.2, 0, Math.PI * 2);
    ctx.stroke();

    // Roman numeral
    ctx.fillStyle = '#f4e3bd';
    ctx.font = 'bold 10px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(numeral, 0, 0.5);

    ctx.restore();
  }

  private renderSealHUD(ctx: CanvasRenderingContext2D, rightX: number, topY: number): void {
    ctx.save();
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#5c3b1e';
    ctx.font = 'italic 13px Georgia, serif';
    ctx.fillText(`Seals ${this.getCollectedCount()} / ${this.getTotalCount()}`, rightX, topY - 2);

    const pipSize = 9;
    const gap = 6;
    const startX = rightX - (this.seals.length * (pipSize + gap) - gap);
    const pipY = topY + 18;

    this.seals.forEach((s, i) => {
      const cx = startX + i * (pipSize + gap) + pipSize / 2;
      ctx.beginPath();
      ctx.arc(cx, pipY + pipSize / 2, pipSize / 2, 0, Math.PI * 2);
      ctx.fillStyle = s.collected ? '#8b2f24' : 'rgba(116, 86, 52, 0.18)';
      ctx.fill();
      ctx.strokeStyle = s.collected ? '#d4a64a' : 'rgba(72, 46, 22, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    });

    ctx.restore();
  }

  private spawnSealBurst(x: number, y: number): void {
    const count = 14;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const spd = 48 + Math.random() * 88;
      this.bursts.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6
      });
    }
  }
}
