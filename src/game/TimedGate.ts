import type { Player } from './Player';

export interface TimedGateOptions {
  x: number;
  y: number; // Top of gate when closed
  w: number;
  h: number;
  openDuration?: number;
  closedDuration?: number;
  phaseOffset?: number;
}

export class TimedGate {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;

  private readonly openDuration: number;
  private readonly closedDuration: number;
  private readonly cycleDuration: number;
  private timer: number;
  private openAmount = 0; // 0 = closed, 1 = fully open
  private forcedOpen = false;

  constructor(opts: TimedGateOptions) {
    this.x = opts.x;
    this.y = opts.y;
    this.w = opts.w;
    this.h = opts.h;
    this.openDuration = opts.openDuration ?? 3.2;
    this.closedDuration = opts.closedDuration ?? 2.8;
    this.cycleDuration = this.openDuration + this.closedDuration;
    this.timer = (opts.phaseOffset ?? 0) % this.cycleDuration;
    this.openAmount = this.isTargetOpen() ? 1 : 0;
  }

  private isTargetOpen(): boolean {
    return this.timer < this.openDuration;
  }

  isOpen(): boolean {
    return this.openAmount > 0.65;
  }

  setForcedOpen(open: boolean): void {
    this.forcedOpen = open;
  }

  update(dt: number): void {
    if (!this.forcedOpen) {
      this.timer = (this.timer + dt) % this.cycleDuration;
    }
    const target = this.forcedOpen || this.isTargetOpen() ? 1 : 0;
    const speed = 5.5;
    this.openAmount += (target - this.openAmount) * Math.min(1, dt * speed);
  }

  /** Blocks the player horizontally when the gate is closed. */
  resolveCollision(player: Player): void {
    if (this.isOpen()) return;

    const pBox = player.getAABB();
    const closedBottom = this.y + this.h * (1 - this.openAmount);

    const overlapY = pBox.y < closedBottom && pBox.y + pBox.h > this.y;
    const overlapX = pBox.x < this.x + this.w && pBox.x + pBox.w > this.x;

    if (overlapX && overlapY) {
      const gateCenter = this.x + this.w / 2;
      if (player.x < gateCenter) {
        player.x = this.x - pBox.w / 2;
      } else {
        player.x = this.x + this.w + pBox.w / 2;
      }
      player.vx = 0;
    }
  }

  render(ctx: CanvasRenderingContext2D): void {
    const currentH = Math.max(4, this.h * (1 - this.openAmount));
    const isCurrentlyOpen = this.isTargetOpen();
    const phaseTime = isCurrentlyOpen
      ? this.timer / this.openDuration
      : (this.timer - this.openDuration) / this.closedDuration;

    ctx.save();

    // 1. Wrought-iron gate bars
    if (currentH > 6) {
      ctx.fillStyle = 'rgba(42, 34, 28, 0.88)';
      ctx.strokeStyle = '#1d140e';
      ctx.lineWidth = 1.4;

      const barCount = 3;
      const spacing = this.w / (barCount + 1);
      for (let i = 1; i <= barCount; i++) {
        const bx = this.x + spacing * i - 2;
        ctx.fillRect(bx, this.y, 4, currentH);
        ctx.strokeRect(bx, this.y, 4, currentH);
      }

      // Bottom brass crossbar
      ctx.fillStyle = '#b48739';
      ctx.fillRect(this.x, this.y + currentH - 6, this.w, 6);
      ctx.strokeRect(this.x, this.y + currentH - 6, this.w, 6);
    }

    // 2. Top brass lintel housing
    ctx.fillStyle = '#8b6528';
    ctx.strokeStyle = '#2b1a0e';
    ctx.lineWidth = 1.6;
    ctx.fillRect(this.x - 4, this.y - 12, this.w + 8, 12);
    ctx.strokeRect(this.x - 4, this.y - 12, this.w + 8, 12);

    // 3. Diegetic countdown arc on the keystone
    const cx = this.x + this.w / 2;
    const cy = this.y - 6;
    ctx.strokeStyle = isCurrentlyOpen ? '#6db0cc' : '#c86432';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, cy, 4.2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - phaseTime));
    ctx.stroke();

    ctx.restore();
  }
}
