export interface Gear {
  x: number;
  y: number;
  radius: number;
  teeth: number;
  angle: number;
  omega: number;
  parentIndex: number | null;
  color: string;
}

export class GearTrain {
  readonly gears: Gear[];
  private driveOmega = 0.7; // rad/s of primary gear
  private readonly targetBaseOmega = 0.7;
  private readonly damping = 1.8;

  constructor(width: number, height: number) {
    const cx = width / 2;
    const cy = height / 2 - 6;

    // 6 intermeshing antique brass gears mounted symmetrically behind the clepsydra dais
    this.gears = [
      // 0: Primary drive gear (center)
      { x: cx, y: cy, radius: 48, teeth: 16, angle: 0, omega: 0, parentIndex: null, color: 'rgba(180, 136, 58, 0.24)' },
      // 1: Right meshed gear (smaller, faster, counter-rotating)
      { x: cx + 76, y: cy + 10, radius: 30, teeth: 10, angle: 0.3, omega: 0, parentIndex: 0, color: 'rgba(156, 114, 46, 0.22)' },
      // 2: Left meshed gear (medium, counter-rotating)
      { x: cx - 82, y: cy + 14, radius: 36, teeth: 12, angle: 0.15, omega: 0, parentIndex: 0, color: 'rgba(156, 114, 46, 0.22)' },
      // 3: Lower-left follower gear (coupled to gear 2, same direction as drive gear)
      { x: cx - 134, y: cy + 52, radius: 24, teeth: 8, angle: 0, omega: 0, parentIndex: 2, color: 'rgba(128, 86, 36, 0.2)' },
      // 4: Lower-right follower gear (coupled to gear 1, same direction as drive gear)
      { x: cx + 124, y: cy + 44, radius: 26, teeth: 9, angle: 0.2, omega: 0, parentIndex: 1, color: 'rgba(128, 86, 36, 0.2)' },
      // 5: Upper-right escapement gear (coupled to gear 1, tiny high-speed crown wheel)
      { x: cx + 104, y: cy - 36, radius: 20, teeth: 7, angle: 0.1, omega: 0, parentIndex: 1, color: 'rgba(170, 126, 48, 0.22)' }
    ];
  }

  /** Transfers an angular momentum burst into the drive gear (e.g. on seal collection). */
  impulse(deltaOmega: number): void {
    this.driveOmega += deltaOmega;
  }

  update(dt: number, waterRatio: number, active: boolean, highPressure = false): void {
    const pressureMult = highPressure ? 1.65 : 1;
    const targetOmega =
      active && waterRatio > 0
        ? this.targetBaseOmega * pressureMult * (0.45 + 0.75 * waterRatio)
        : 0;

    // Smooth momentum transfer toward target speed (inertia & damping)
    this.driveOmega += (targetOmega - this.driveOmega) * Math.min(1, dt * this.damping);

    for (const g of this.gears) {
      if (g.parentIndex === null) {
        g.omega = this.driveOmega;
      } else {
        const parent = this.gears[g.parentIndex];
        // Coupled gear ratio: reverses direction and scales by tooth count
        g.omega = -parent.omega * (parent.teeth / g.teeth);
      }
      g.angle += g.omega * dt;
    }
  }

  render(ctx: CanvasRenderingContext2D): void {
    for (const g of this.gears) {
      this.renderGear(ctx, g);
    }
  }

  private renderGear(ctx: CanvasRenderingContext2D, g: Gear): void {
    const innerR = g.radius * 0.78;
    const toothDepth = g.radius * 0.18;
    const outerR = g.radius + toothDepth;

    ctx.save();
    ctx.translate(g.x, g.y);
    ctx.rotate(g.angle);

    ctx.fillStyle = g.color;
    ctx.strokeStyle = 'rgba(72, 46, 22, 0.34)';
    ctx.lineWidth = 1.4;

    // Gear teeth silhouette
    ctx.beginPath();
    const step = (Math.PI * 2) / g.teeth;
    for (let i = 0; i < g.teeth; i++) {
      const a0 = i * step;
      const a1 = a0 + step * 0.22;
      const a2 = a0 + step * 0.42;
      const a3 = a0 + step * 0.68;
      const a4 = a0 + step * 0.88;

      if (i === 0) ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      else ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);

      ctx.lineTo(Math.cos(a1) * innerR, Math.sin(a1) * innerR);
      ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
      ctx.lineTo(Math.cos(a3) * outerR, Math.sin(a3) * outerR);
      ctx.lineTo(Math.cos(a4) * innerR, Math.sin(a4) * innerR);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner cutout ring & spokes
    const hubR = g.radius * 0.28;
    const rimR = g.radius * 0.68;
    ctx.strokeStyle = 'rgba(72, 46, 22, 0.28)';
    ctx.lineWidth = 2.2;
    for (let s = 0; s < 4; s++) {
      const sa = (s * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(sa) * hubR, Math.sin(sa) * hubR);
      ctx.lineTo(Math.cos(sa) * rimR, Math.sin(sa) * rimR);
      ctx.stroke();
    }

    // Center axle pin
    ctx.fillStyle = 'rgba(116, 82, 40, 0.42)';
    ctx.beginPath();
    ctx.arc(0, 0, hubR * 0.65, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }
}
