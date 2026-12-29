import type { Platform } from './Environment';
import type { Input } from './Input';
import {
  applyGravity,
  getBodyAABB,
  integratePosition,
  resolveOneWayPlatforms,
  resolveWorldBounds
} from './Physics';
import type { AABB, PhysicsBody, WorldBounds } from './Physics';

export type PlayerAnimState = 'idle' | 'walk' | 'jump' | 'fall';

export type PlayerBounds = WorldBounds;

interface DustParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  gold: boolean;
}

const FEET_OFFSET = 22;
const MOVE_SPEED = 245;
const ACCEL = 1900;
const AIR_ACCEL = 1500;
const DECEL = 1700;
const AIR_DECEL = 420;
const JUMP_SPEED = -520;
const DOUBLE_JUMP_SPEED = -465;
const COYOTE_TIME = 0.1;
const JUMP_BUFFER_TIME = 0.12;
const MAX_JUMPS = 2;

export class Player {
  x: number;
  y: number;
  vx = 0;
  vy = 0;

  private facing: 1 | -1 = 1;
  private animState: PlayerAnimState = 'idle';
  private animTime = 0;
  private grounded = false;
  private jumpsRemaining = MAX_JUMPS;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private dropThroughTimer = 0;

  private scaleX = 1;
  private scaleY = 1;
  private invulnTimer = 0;
  private particles: DustParticle[] = [];

  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
  }

  getState(): PlayerAnimState {
    return this.animState;
  }

  getAABB(): AABB {
    return getBodyAABB(this.asPhysicsBody());
  }

  private asPhysicsBody(): PhysicsBody {
    return {
      x: this.x,
      y: this.y,
      vx: this.vx,
      vy: this.vy,
      halfWidth: 11,
      feetOffset: FEET_OFFSET,
      headOffset: 24,
      grounded: this.grounded
    };
  }

  private syncFromBody(body: PhysicsBody): void {
    this.x = body.x;
    this.y = body.y;
    this.vx = body.vx;
    this.vy = body.vy;
    this.grounded = body.grounded;
  }

  isGrounded(): boolean {
    return this.grounded;
  }

  isInvulnerable(): boolean {
    return this.invulnTimer > 0;
  }

  triggerHurt(knockbackVx: number, knockbackVy: number): void {
    this.vx = knockbackVx;
    this.vy = knockbackVy;
    this.grounded = false;
    this.invulnTimer = 1.1;
    this.scaleX = 1.2;
    this.scaleY = 0.82;
    this.spawnBurst(this.x, this.y, 7, false);
  }

  update(dt: number, input: Input, bounds: PlayerBounds, platforms: Platform[] = []): void {
    const wasGrounded = this.grounded;
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);

    // 1. Horizontal movement with ground vs. air acceleration & friction
    const axis = input.getHorizontalAxis();
    const accel = this.grounded ? ACCEL : AIR_ACCEL;
    const decel = this.grounded ? DECEL : AIR_DECEL;

    if (axis !== 0) {
      this.vx += axis * accel * dt;
      if (Math.abs(this.vx) > MOVE_SPEED) {
        this.vx = Math.sign(this.vx) * MOVE_SPEED;
      }
      this.facing = axis > 0 ? 1 : -1;
    } else {
      const drop = decel * dt;
      if (Math.abs(this.vx) <= drop) this.vx = 0;
      else this.vx -= Math.sign(this.vx) * drop;
    }

    // 2. Jump buffering, coyote time, and double jump
    const jumpPressed =
      input.wasPressed('Space') || input.wasPressed('ArrowUp') || input.wasPressed('KeyW');
    const jumpReleased =
      input.wasReleased('Space') || input.wasReleased('ArrowUp') || input.wasReleased('KeyW');
    const dropPressed = input.wasPressed('ArrowDown') || input.wasPressed('KeyS');

    if (jumpPressed) this.jumpBufferTimer = JUMP_BUFFER_TIME;
    else this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);

    if (this.grounded) this.coyoteTimer = COYOTE_TIME;
    else this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);

    if (dropPressed && this.grounded) {
      this.dropThroughTimer = 0.22;
      this.grounded = false;
      this.coyoteTimer = 0;
    } else {
      this.dropThroughTimer = Math.max(0, this.dropThroughTimer - dt);
    }

    if (this.jumpBufferTimer > 0) {
      if (this.coyoteTimer > 0) {
        this.performJump(JUMP_SPEED, false);
      } else if (this.jumpsRemaining > 0) {
        this.performJump(DOUBLE_JUMP_SPEED, true);
      }
    }

    // Variable jump height when jump key is released early
    if (jumpReleased && this.vy < -180) {
      this.vy *= 0.55;
    }

    // 3. Gravity, integration, and collision resolution via Physics system
    const prevFeetY = this.y + FEET_OFFSET;
    const prevVy = this.vy;
    const body = this.asPhysicsBody();

    applyGravity(body, dt);
    integratePosition(body, dt);
    resolveOneWayPlatforms(body, prevFeetY, platforms, bounds.maxY, this.dropThroughTimer > 0);
    resolveWorldBounds(body, bounds);
    this.syncFromBody(body);

    // 6. Landing feedback & jump reset
    if (this.grounded) {
      this.jumpsRemaining = MAX_JUMPS;
      if (!wasGrounded && prevVy > 160) {
        this.scaleX = 1.22;
        this.scaleY = 0.8;
        this.spawnBurst(this.x, this.y + FEET_OFFSET, 6, false);
      }
    }

    // Smoothly return squash & stretch back to normal
    this.scaleX += (1 - this.scaleX) * Math.min(1, dt * 14);
    this.scaleY += (1 - this.scaleY) * Math.min(1, dt * 14);

    // 7. Update dust particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.94;
      pt.vy *= 0.94;
    }

    // 8. Animation state
    if (!this.grounded) {
      this.animState = this.vy < 0 ? 'jump' : 'fall';
      this.animTime += dt * 4;
    } else if (Math.abs(this.vx) > 12) {
      this.animState = 'walk';
      this.animTime += dt * 10;
    } else {
      this.animState = 'idle';
      this.animTime += dt * 2.4;
    }
  }

  private performJump(speed: number, isDouble: boolean): void {
    this.vy = speed;
    this.grounded = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.jumpsRemaining = isDouble ? 0 : MAX_JUMPS - 1;
    this.scaleX = 0.84;
    this.scaleY = 1.18;
    this.spawnBurst(this.x, this.y + FEET_OFFSET, isDouble ? 8 : 5, isDouble);
  }

  private spawnBurst(x: number, y: number, count: number, gold: boolean): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.PI + ((i + 0.5) / count) * Math.PI + (Math.random() - 0.5) * 0.35;
      const spd = 28 + Math.random() * 58;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y - 2,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd * 0.5,
        life: 0.25 + Math.random() * 0.18,
        maxLife: 0.43,
        size: 2 + Math.random() * 2.2,
        gold
      });
    }
  }

  render(ctx: CanvasRenderingContext2D): void {
    // 0. Jump / landing dust particles
    for (const pt of this.particles) {
      const alpha = Math.max(0, pt.life / pt.maxLife) * 0.72;
      ctx.fillStyle = pt.gold
        ? `rgba(218, 174, 72, ${alpha.toFixed(3)})`
        : `rgba(116, 86, 52, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * (pt.life / pt.maxLife), 0, Math.PI * 2);
      ctx.fill();
    }

    const isWalking = this.animState === 'walk';
    const isAirborne = this.animState === 'jump' || this.animState === 'fall';
    const bob = isWalking ? Math.abs(Math.sin(this.animTime)) * -4 : isAirborne ? -2 : Math.sin(this.animTime) * -1.8;
    const stride = isWalking ? Math.sin(this.animTime) * 7 : isAirborne ? 4 : 0;
    const armSwing = isWalking ? Math.sin(this.animTime + Math.PI) * 6 : isAirborne ? -8 : Math.sin(this.animTime) * 1.5;
    const cloakSway = isWalking ? Math.sin(this.animTime) * 3 : isAirborne ? (this.animState === 'fall' ? 5 : -3) : Math.sin(this.animTime * 0.8) * 1.2;

    ctx.save();
    ctx.translate(this.x, this.y);

    // Invulnerability blink after ink hazard hit
    if (this.invulnTimer > 0 && Math.floor(this.invulnTimer * 14) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }

    // 1. Ink-wash ground shadow
    ctx.fillStyle = this.grounded ? 'rgba(58, 36, 16, 0.24)' : 'rgba(58, 36, 16, 0.1)';
    ctx.beginPath();
    ctx.ellipse(0, 22, isWalking ? 15 : 14, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Squash & stretch anchored near the boots
    ctx.translate(0, FEET_OFFSET);
    ctx.scale(this.facing * this.scaleX, this.scaleY);
    ctx.translate(0, -FEET_OFFSET + bob);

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

    // 4. Scholar's robe / cloak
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

    // Crimson stole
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

    ctx.fillStyle = 'rgba(222, 178, 76, 0.28)';
    ctx.beginPath();
    ctx.arc(8, 12, 8, 0, Math.PI * 2);
    ctx.fill();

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
