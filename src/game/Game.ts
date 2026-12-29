import { Engine } from '../engine';
import type { EngineContext, Scene } from '../engine';
import type { GameConfig } from './types';

function drawFrame({ ctx, width, height }: EngineContext): void {
  ctx.strokeStyle = 'rgba(201, 169, 106, 0.22)';
  ctx.lineWidth = 1;
  ctx.strokeRect(20, 20, width - 40, height - 40);
}

class TitleScene implements Scene {
  private elapsed = 0;
  private startPressed = true;

  enter(): void {
    this.elapsed = 0;
    this.startPressed = true;
  }

  update(dt: number, engine: EngineContext): void {
    this.elapsed += dt;
    const enterDown = engine.input.isDown('Enter') || engine.input.isDown('Space');

    if (enterDown && !this.startPressed) {
      engine.switchScene('play');
    }
    this.startPressed = enterDown;
  }

  render(engine: EngineContext): void {
    const { ctx, width, height } = engine;
    drawFrame(engine);

    const pulse = 0.6 + 0.4 * Math.sin(this.elapsed * 3);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = '#c9a96a';
    ctx.font = '600 44px Georgia, serif';
    ctx.fillText('Chronicle Clepsydra', width / 2, height / 2 - 28);

    ctx.fillStyle = '#9aa8ba';
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText('960 × 540 logical canvas • Fixed-timestep engine', width / 2, height / 2 + 16);

    ctx.fillStyle = `rgba(230, 237, 243, ${pulse.toFixed(2)})`;
    ctx.font = '500 18px system-ui, sans-serif';
    ctx.fillText('Press Enter or Space to Start', width / 2, height / 2 + 78);
  }
}

class PlayScene implements Scene {
  private paused = false;
  private pausePressed = true;
  private startPressed = true;

  enter(): void {
    this.paused = false;
    this.pausePressed = true;
    this.startPressed = true;
  }

  update(_dt: number, engine: EngineContext): void {
    const pauseDown = engine.input.isDown('Escape') || engine.input.isDown('KeyP');
    const enterDown = engine.input.isDown('Enter') || engine.input.isDown('Space');

    if (!this.paused && pauseDown && !this.pausePressed) {
      this.paused = true;
    } else if (this.paused && ((pauseDown && !this.pausePressed) || (enterDown && !this.startPressed))) {
      this.paused = false;
    }

    this.pausePressed = pauseDown;
    this.startPressed = enterDown;
  }

  render(engine: EngineContext): void {
    const { ctx, width, height } = engine;
    drawFrame(engine);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#8b949e';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('PLAYING • Press Esc or P to pause', 36, 32);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(201, 169, 106, 0.45)';
    ctx.font = '500 20px system-ui, sans-serif';
    ctx.fillText('Game Viewport Ready', width / 2, height / 2);

    if (this.paused) {
      ctx.fillStyle = 'rgba(7, 9, 14, 0.62)';
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = '#e6edf3';
      ctx.font = '600 32px Georgia, serif';
      ctx.fillText('Paused', width / 2, height / 2 - 14);

      ctx.fillStyle = '#9aa8ba';
      ctx.font = '15px system-ui, sans-serif';
      ctx.fillText('Press Esc, P, or Enter to resume', width / 2, height / 2 + 24);
    }
  }
}

export class Game {
  private readonly engine: Engine;

  constructor(canvas: HTMLCanvasElement, config?: Partial<GameConfig>) {
    this.engine = new Engine(canvas, {
      width: config?.width ?? 960,
      height: config?.height ?? 540,
      backgroundColor: config?.backgroundColor ?? '#0f1621'
    });

    this.engine.registerScene('title', new TitleScene());
    this.engine.registerScene('play', new PlayScene());
  }

  start(): void {
    this.engine.start('title');
  }

  stop(): void {
    this.engine.stop();
  }
}
