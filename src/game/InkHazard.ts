import { intersectsAABB } from './Physics';
import type { AABB } from './Physics';
import type { Player } from './Player';

interface InkBlot {
  x: number;
  baseX: number;
  y: number;
  radius: number;
  cycleDuration: number;
  timer: number;
  moveRange: number;
  moveSpeed: number;
  movePhase: number;
}

interface InkSplash {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

export class InkHazard {
  private readonly blots: InkBlot[];
  private hitCooldown = 0;
  private splashes: InkSplash[] = [];

  constructor() {
    this.blots = [
      { x: 205, baseX: 205, y: 454, radius: 16, cycleDuration: 5.0, timer: 0, moveRange: 58, moveSpeed: 1.5, movePhase: 0 },
      { x: 480, baseX: 480, y: 454, radius: 18, cycleDuration: 6.0, timer: 2.2, moveRange: 72, moveSpeed: 1.2, movePhase: 1.6 },
      { x: 755, baseX: 755, y: 454, radius: 16, cycleDuration: 5.4, timer: 3.6, moveRange: 58, moveSpeed: 1.6, movePhase: 3.1 },
      { x: 420, baseX: 420, y: 254, radius: 14, cycleDuration: 6.5, timer: 1.0, moveRange: 44, moveSpeed: 1.8, movePhase: 0.8 }
    ];
  }

  reset(): void {
    this.hitCooldown = 0;
    this.splashes = [];
  }

  /**
   * Updates hazard fade cycles and checks collision against the player.
   * Returns true if the player took ink hazard damage this step.
   */
  update(dt: number, player: Player, level = 1): boolean {
    this.hitCooldown = Math.max(0, this.hitCooldown - dt);
    const highPressure = level >= 2;
    const cycleMult = highPressure ? 1.3 : 1;

    for (let i = this.splashes.length - 1; i >= 0; i--) {
      const s = this.splashes[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.splashes.splice(i, 1);
        continue;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 260 * dt;
    }

    const pBox = player.getAABB();
    let hit = false;

    for (const b of this.blots) {
      b.timer = (b.timer + dt * cycleMult) % b.cycleDuration;
      if (highPressure) {
        b.movePhase += dt * b.moveSpeed;
        b.x = b.baseX + Math.sin(b.movePhase) * b.moveRange;
      } else {
        b.x = b.baseX;
      }
      const alpha = this.getAlpha(b);

      // Only deal damage when the ink blot is strongly materialized
      if (alpha > 0.72 && this.hitCooldown <= 0 && !player.isInvulnerable()) {
        const bBox: AABB = {
          x: b.x - b.radius * 0.8,
          y: b.y - b.radius * 0.8,
          w: b.radius * 1.6,
          h: b.radius * 1.6
        };
        if (intersectsAABB(pBox, bBox)) {
          this.hitCooldown = 1.1;
          hit = true;
          const dir = player.x < b.x ? -1 : 1;
          player.triggerHurt(dir * 220, -270);
          this.spawnSplash(player.x, player.y + 8);
        }
      }
    }

    return hit;
  }

  private spawnSplash(x: number, y: number): void {
    for (let i = 0; i < 10; i++) {
      const angle = (i / 10) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
      const spd = 45 + Math.random() * 85;
      this.splashes.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 45,
        life: 0.35 + Math.random() * 0.2,
        maxLife: 0.55
      });
    }
  }

  private getAlpha(b: InkBlot): number {
    const p = b.timer / b.cycleDuration;
    if (p < 0.25) return (p / 0.25) * 0.95;        // Fade in
    if (p < 0.55) return 0.95;                      // Active peak
    if (p < 0.75) return ((0.75 - p) / 0.2) * 0.95; // Fade out
    return 0;                                       // Dormant
  }

  render(ctx: CanvasRenderingContext2D): void {
    for (const b of this.blots) {
      const alpha = this.getAlpha(b);
      if (alpha <= 0.03) continue;

      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.globalAlpha = alpha;

      // Outer warning scratch ring when nearing active phase
      if (alpha > 0.65) {
        ctx.strokeStyle = 'rgba(138, 46, 36, 0.75)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, b.radius + 5, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Central blotched ink splatter
      ctx.fillStyle = '#241711';
      ctx.beginPath();
      ctx.arc(0, 0, b.radius, 0, Math.PI * 2);
      ctx.fill();

      // Secondary organic marginalia droplets
      ctx.beginPath();
      ctx.arc(-b.radius * 0.72, -b.radius * 0.42, b.radius * 0.34, 0, Math.PI * 2);
      ctx.arc(b.radius * 0.68, b.radius * 0.38, b.radius * 0.28, 0, Math.PI * 2);
      ctx.arc(b.radius * 0.22, -b.radius * 0.78, b.radius * 0.22, 0, Math.PI * 2);
      ctx.fill();

      // Subtle crimson rune core
      ctx.fillStyle = '#8b2f24';
      ctx.beginPath();
      ctx.arc(0, 0, b.radius * 0.32, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    // Impact ink splash droplets
    for (const s of this.splashes) {
      const a = Math.max(0, s.life / s.maxLife);
      ctx.fillStyle = `rgba(42, 24, 16, ${(a * 0.85).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 2.2 + a * 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
