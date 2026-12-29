import { Input } from './Input';
import type { GameConfig } from './types';

export class Game {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly input = new Input();
  private readonly config: GameConfig;
  private rafId: number | null = null;
  private lastTime = 0;

  constructor(private readonly canvas: HTMLCanvasElement, config?: Partial<GameConfig>) {
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D rendering context.');
    }

    this.ctx = ctx;
    this.config = {
      width: canvas.width,
      height: canvas.height,
      backgroundColor: '#161b22',
      ...config
    };
  }

  start(): void {
    if (this.rafId !== null) return;
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  stop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.input.dispose();
  }

  private loop = (now: number): void => {
    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;

    this.update(dt);
    this.render();

    this.rafId = requestAnimationFrame(this.loop);
  };

  private update(_dt: number): void {
    // Game state updates go here. Use this.input.isDown(...) for controls.
    void this.input;
  }

  private render(): void {
    const { width, height, backgroundColor } = this.config;
    this.ctx.fillStyle = backgroundColor;
    this.ctx.fillRect(0, 0, width, height);

    this.ctx.fillStyle = '#e6edf3';
    this.ctx.font = '600 28px system-ui, sans-serif';
    this.ctx.textAlign = 'center';
    this.ctx.fillText('Chronicle Clepsydra', width / 2, height / 2 - 8);

    this.ctx.fillStyle = '#8b949e';
    this.ctx.font = '14px system-ui, sans-serif';
    this.ctx.fillText('Project initialized — ready to build', width / 2, height / 2 + 24);
  }
}
