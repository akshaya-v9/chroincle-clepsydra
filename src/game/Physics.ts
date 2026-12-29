import type { Platform } from './Environment';

export interface AABB {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PhysicsBody {
  x: number;
  y: number;
  vx: number;
  vy: number;
  halfWidth: number;
  feetOffset: number;
  headOffset: number;
  grounded: boolean;
}

export interface WorldBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export const DEFAULT_GRAVITY = 1280;
export const DEFAULT_FALL_MULT = 1.28;
export const DEFAULT_MAX_FALL_SPEED = 780;

/** General-purpose axis-aligned bounding box overlap test. */
export function intersectsAABB(a: AABB, b: AABB): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/** Returns the world-space AABB for a physics body. */
export function getBodyAABB(body: PhysicsBody): AABB {
  return {
    x: body.x - body.halfWidth,
    y: body.y - body.headOffset,
    w: body.halfWidth * 2,
    h: body.headOffset + body.feetOffset
  };
}

/** Applies gravity with optional heavier fall multiplier and terminal velocity. */
export function applyGravity(
  body: PhysicsBody,
  dt: number,
  gravity = DEFAULT_GRAVITY,
  fallMultiplier = DEFAULT_FALL_MULT,
  maxFallSpeed = DEFAULT_MAX_FALL_SPEED
): void {
  const g = body.vy > 0 ? gravity * fallMultiplier : gravity;
  body.vy = Math.min(body.vy + g * dt, maxFallSpeed);
}

/** Integrates body velocity into position. */
export function integratePosition(body: PhysicsBody, dt: number): void {
  body.x += body.vx * dt;
  body.y += body.vy * dt;
}

/**
 * Resolves downward landing collisions against one-way platforms.
 * Returns true if the body landed on a platform this step.
 */
export function resolveOneWayPlatforms(
  body: PhysicsBody,
  prevFeetY: number,
  platforms: Platform[],
  floorY: number,
  allowDropThrough: boolean
): boolean {
  if (body.vy < 0) {
    body.grounded = false;
    return false;
  }

  const nextFeetY = body.y + body.feetOffset;

  for (const p of platforms) {
    const withinX = body.x + body.halfWidth > p.x && body.x - body.halfWidth < p.x + p.w;
    const isDropThroughable = p.style !== 'stone' || p.y < floorY;
    if (allowDropThrough && isDropThroughable) continue;

    if (withinX && prevFeetY <= p.y + 6 && nextFeetY >= p.y) {
      body.y = p.y - body.feetOffset;
      body.vy = 0;
      body.grounded = true;
      return true;
    }
  }

  body.grounded = false;
  return false;
}

/** Clamps a physics body inside the manuscript world bounds. */
export function resolveWorldBounds(body: PhysicsBody, bounds: WorldBounds): void {
  if (body.x < bounds.minX) {
    body.x = bounds.minX;
    body.vx = 0;
  } else if (body.x > bounds.maxX) {
    body.x = bounds.maxX;
    body.vx = 0;
  }

  if (body.y < bounds.minY) {
    body.y = bounds.minY;
    if (body.vy < 0) body.vy = 0;
  } else if (body.y > bounds.maxY) {
    body.y = bounds.maxY;
    body.vy = 0;
    body.grounded = true;
  }
}
