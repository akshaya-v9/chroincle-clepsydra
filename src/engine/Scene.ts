import type { Input } from '../game/Input';

export interface EngineContext {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  readonly width: number;
  readonly height: number;
  readonly input: Input;
  switchScene: (name: string) => void;
}

export interface Scene {
  enter?(ctx: EngineContext): void;
  exit?(ctx: EngineContext): void;
  update(dt: number, ctx: EngineContext): void;
  render(ctx: EngineContext): void;
}
