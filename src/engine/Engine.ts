import { Input } from '../game/Input';
import type { EngineContext, Scene } from './Scene';

export interface EngineOptions {
  width?: number;
  height?: number;
  fixedStep?: number;
  maxDelta?: number;
  backgroundColor?: string;
}

export class Engine {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  readonly width: number;
  readonly height: number;
  readonly input = new Input();

  private readonly fixedStep: number;
  private readonly maxDelta: number;
  private readonly backgroundColor: string;
  private readonly scenes = new Map<string, Scene>();

  private activeScene: Scene | null = null;
  private rafId: number | null = null;
  private lastTime = 0;
  private accumulator = 0;

  private readonly engineContext: EngineContext;

  constructor(canvas: HTMLCanvasElement, options: EngineOptions = {}) {
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D rendering context.');
    }

    this.canvas = canvas;
    this.ctx = ctx;
    this.width = options.width ?? 960;
    this.height = options.height ?? 540;
    this.fixedStep = options.fixedStep ?? 1 / 60;
    this.maxDelta = options.maxDelta ?? 0.05;
    this.backgroundColor = options.backgroundColor ?? '#0f1621';

    this.engineContext = {
      canvas: this.canvas,
      ctx: this.ctx,
      width: this.width,
      height: this.height,
      input: this.input,
      switchScene: (name: string) => this.switchScene(name)
    };

    this.handleResize();
    window.addEventListener('resize', this.handleResize);
  }

  registerScene(name: string, scene: Scene): this {
    this.scenes.set(name, scene);
    return this;
  }

  switchScene(name: string): void {
    const next = this.scenes.get(name);
    if (!next) {
      throw new Error(`Scene "${name}" is not registered.`);
    }

    this.activeScene?.exit?.(this.engineContext);
    this.activeScene = next;
    this.activeScene.enter?.(this.engineContext);
  }

  start(initialScene?: string): void {
    if (initialScene) {
      this.switchScene(initialScene);
    }
    if (this.rafId !== null) return;
    this.lastTime = performance.now();
    this.accumulator = 0;
    this.rafId = requestAnimationFrame(this.loop);
  }

  stop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.activeScene?.exit?.(this.engineContext);
    this.activeScene = null;
    window.removeEventListener('resize', this.handleResize);
    this.input.dispose();
  }

  private handleResize = (): void => {
    const parent = this.canvas.parentElement;
    const availW = Math.max(320, (parent?.clientWidth ?? window.innerWidth) - 32);
    const availH = Math.max(180, (parent?.clientHeight ?? window.innerHeight) - 32);

    const scale = Math.min(availW / this.width, availH / this.height);
    const cssW = Math.floor(this.width * scale);
    const cssH = Math.floor(this.height * scale);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.style.width = `${cssW}px`;
    this.canvas.style.height = `${cssH}px`;
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);

    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  private loop = (now: number): void => {
    const frameDelta = Math.min((now - this.lastTime) / 1000, this.maxDelta);
    this.lastTime = now;
    this.accumulator += frameDelta;

    while (this.accumulator >= this.fixedStep) {
      this.activeScene?.update(this.fixedStep, this.engineContext);
      this.input.endFrame();
      this.accumulator -= this.fixedStep;
    }

    this.ctx.fillStyle = this.backgroundColor;
    this.ctx.fillRect(0, 0, this.width, this.height);
    this.activeScene?.render(this.engineContext);

    this.rafId = requestAnimationFrame(this.loop);
  };
}
