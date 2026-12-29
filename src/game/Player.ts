import type { Input } from './Input';

export type PlayerAnimState = 'idle' | 'walk';

export interface PlayerBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export class Player {
  x: number;
  y: number;
  readonly speed = 195;

  private facing: 1 | -1 = 1;
  private animState: PlayerAnimState = 'idle';
  private animTime = 0;

  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
  }

  getState(): PlayerAnimState {
    return this.animState;
  }

  update(dt: number, input: Input, bounds: PlayerBounds): void {
    let dx = 0;
    let dy = 0;

    if (input.isDown('ArrowLeft') || input.isDown('KeyA')) dx -= 1;
    if (input.isDown('ArrowRight') || input.isDown('KeyD')) dx += 1;
    if (input.isDown('ArrowUp') || input.isDown('KeyW')) dy -= 1;
    if (input.isDown('ArrowDown') || input.isDown('KeyS')) dy += 1;

    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;

      this.x += dx * this.speed * dt;
      this.y += dy * this.speed * dt;

      if (dx < 0) this.facing = -1;
      else if (dx > 0) this.facing = 1;

      this.animState = 'walk';
      this.animTime += dt * 10;
    } else {
      this.animState = 'idle';
      this.animTime += dt * 2.4;
    }

    // Clamp to manuscript margins
    this.x = Math.max(bounds.minX, Math.min(bounds.maxX, this.x));
    this.y = Math.max(bounds.minY, Math.min(bounds.maxY, this.y));
  }

  render(ctx: CanvasRenderingContext2D): void {
    const isWalking = this.animState === 'walk';
    const bob = isWalking ? Math.abs(Math.sin(this.animTime)) * -4 : Math.sin(this.animTime) * -1.8;
    const stride = isWalking ? Math.sin(this.animTime) * 7 : 0;
    const armSwing = isWalking ? Math.sin(this.animTime + Math.PI) * 6 : Math.sin(this.animTime) * 1.5;
    const cloakSway = isWalking ? Math.sin(this.animTime) * 3 : Math.sin(this.animTime * 0.8) * 1.2;

    ctx.save();
    ctx.translate(this.x, this.y);

    // 1. Ink-wash ground shadow
    ctx.fillStyle = 'rgba(58, 36, 16, 0.24)';
    ctx.beginPath();
    ctx.ellipse(0, 22, isWalking ? 15 : 14, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Flip horizontally for facing direction
    ctx.scale(this.facing, 1);
    ctx.translate(0, bob);

    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // 2. Back foot
    ctx.fillStyle = '#4a2e1a';
    ctx.strokeStyle = '#2b1a0e';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(-4 - stride, 19, 5, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 3. Front foot
    ctx.beginPath();
    ctx.ellipse(4 + stride, 19, 5, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 4. Scholar's robe / cloak (deep indigo ink with subtle sway)
    ctx.fillStyle = '#2f3d56';
    ctx.strokeStyle = '#1f140c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-10, -4);
    ctx.quadraticCurveTo(-15 - cloakSway, 10, -14 - cloakSway, 18);
    ctx.lineTo(13 + cloakSway * 0.5, 18);
    ctx.quadraticCurveTo(14, 9, 10, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gold hem trim
    ctx.strokeStyle = '#c89b45';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-12.5 - cloakSway, 15.5);
    ctx.lineTo(12 + cloakSway * 0.5, 15.5);
    ctx.stroke();

    // Sash / stole
    ctx.fillStyle = '#8b2f24';
    ctx.beginPath();
    ctx.moveTo(-3, -4);
    ctx.lineTo(3, -4);
    ctx.lineTo(4, 15);
    ctx.lineTo(-2, 15);
    ctx.closePath();
    ctx.fill();

    // 5. Back arm + tiny brass clepsydra lantern
    ctx.save();
    ctx.translate(9, 1);
    ctx.rotate((armSwing * Math.PI) / 180 * 2.2);

    ctx.strokeStyle = '#2f3d56';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(6, 7);
    ctx.stroke();

    // Brass miniature hourglass glow
    ctx.fillStyle = 'rgba(222, 178, 76, 0.28)';
    ctx.beginPath();
    ctx.arc(8, 12, 8, 0, Math.PI * 2);
    ctx.fill();

    // Hourglass frame
    ctx.fillStyle = '#d4a64a';
    ctx.strokeStyle = '#3b2412';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(5, 8);
    ctx.lineTo(11, 8);
    ctx.lineTo(8, 12);
    ctx.lineTo(11, 16);
    ctx.lineTo(5, 16);
    ctx.lineTo(8, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 6. Head
    ctx.fillStyle = '#f2dec0';
    ctx.strokeStyle = '#2b1a0e';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, -12, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Eye
    ctx.fillStyle = '#2b1a0e';
    ctx.beginPath();
    ctx.arc(4, -12.5, 1.5, 0, Math.PI * 2);
    ctx.fill();

    // 7. Hood / Scribe cap
    ctx.fillStyle = '#2f3d56';
    ctx.strokeStyle = '#1f140c';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(-1, -14, 10.5, Math.PI * 0.92, Math.PI * 2.02);
    ctx.quadraticCurveTo(4, -16, -2, -14);
    ctx.quadraticCurveTo(-8, -11, -10.5, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cap gold clasp
    ctx.fillStyle = '#d4a64a';
    ctx.beginPath();
    ctx.arc(-3, -15, 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
