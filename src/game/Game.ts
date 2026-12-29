import { Engine } from '../engine';
import type { EngineContext, Scene } from '../engine';
import { ClepsydraMechanism } from './ClepsydraMechanism';
import { Environment } from './Environment';
import { createParchmentCanvas } from './parchment';
import { Player } from './Player';
import type { GameConfig } from './types';

class TitleScene implements Scene {
  private elapsed = 0;

  constructor(private readonly parchment: HTMLCanvasElement) {}

  enter(): void {
    this.elapsed = 0;
  }

  update(dt: number, engine: EngineContext): void {
    this.elapsed += dt;
    if (engine.input.wasPressed('Enter') || engine.input.wasPressed('Space')) {
      engine.switchScene('play');
    }
  }

  render(engine: EngineContext): void {
    const { ctx, width, height } = engine;
    ctx.drawImage(this.parchment, 0, 0, width, height);

    const pulse = 0.62 + 0.38 * Math.sin(this.elapsed * 2.8);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.strokeStyle = 'rgba(138, 46, 36, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(width / 2 - 120, height / 2 - 74);
    ctx.lineTo(width / 2 + 120, height / 2 - 74);
    ctx.stroke();

    ctx.fillStyle = '#3b2412';
    ctx.font = 'bold 46px Georgia, serif';
    ctx.fillText('Chronicle Clepsydra', width / 2, height / 2 - 28);

    ctx.fillStyle = '#7e2d24';
    ctx.font = 'italic 16px Georgia, serif';
    ctx.fillText('An Illuminated Tale of Measured Time', width / 2, height / 2 + 18);

    ctx.strokeStyle = 'rgba(138, 46, 36, 0.45)';
    ctx.beginPath();
    ctx.moveTo(width / 2 - 120, height / 2 + 48);
    ctx.lineTo(width / 2 + 120, height / 2 + 48);
    ctx.stroke();

    ctx.fillStyle = `rgba(59, 36, 18, ${pulse.toFixed(2)})`;
    ctx.font = '600 18px Georgia, serif';
    ctx.fillText('Press Enter or Space to Begin', width / 2, height / 2 + 92);
  }
}

class PlayScene implements Scene {
  private paused = false;
  private player = new Player(480, 270);
  private environment = new Environment(960, 540);
  private mechanism = new ClepsydraMechanism();

  constructor(private readonly parchment: HTMLCanvasElement) {}

  enter(engine: EngineContext): void {
    this.paused = false;
    this.environment = new Environment(engine.width, engine.height);
    this.player = new Player(engine.width / 2, engine.height - 96);
    this.mechanism = new ClepsydraMechanism();
  }

  update(dt: number, engine: EngineContext): void {
    const pausePressed = engine.input.wasPressed('Escape') || engine.input.wasPressed('KeyP');
    const resumePressed = pausePressed || engine.input.wasPressed('Enter');

    if (!this.paused && pausePressed) {
      this.paused = true;
    } else if (this.paused && resumePressed) {
      this.paused = false;
    }

    if (!this.paused) {
      if (engine.input.wasPressed('KeyR')) {
        this.mechanism.reset();
      }
      this.environment.update(dt);
      this.player.update(
        dt,
        engine.input,
        {
          minX: 102,
          maxX: engine.width - 102,
          minY: 90,
          maxY: engine.height - 96
        },
        this.environment.platforms
      );
      this.mechanism.update(dt, this.player.getAABB());
    }
  }

  render(engine: EngineContext): void {
    const { ctx, width, height } = engine;
    ctx.drawImage(this.parchment, 0, 0, width, height);

    this.environment.render(ctx);
    this.mechanism.render(ctx, width);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#5c3b1e';
    ctx.font = 'italic 14px Georgia, serif';
    ctx.fillText('Folio I  •  A/D or Arrows to move  •  W/Up/Space to jump  •  S/Down to drop  •  Esc/P pause', 92, 42);

    this.player.render(ctx);

    if (this.paused) {
      ctx.fillStyle = 'rgba(42, 26, 12, 0.48)';
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = '#efe0bc';
      ctx.strokeStyle = 'rgba(72, 46, 22, 0.78)';
      ctx.lineWidth = 2;
      ctx.fillRect(width / 2 - 170, height / 2 - 64, 340, 128);
      ctx.strokeRect(width / 2 - 170, height / 2 - 64, 340, 128);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#3b2412';
      ctx.font = 'bold 30px Georgia, serif';
      ctx.fillText('Paused', width / 2, height / 2 - 14);

      ctx.fillStyle = '#6c4726';
      ctx.font = 'italic 15px Georgia, serif';
      ctx.fillText('Press Esc, P, or Enter to resume', width / 2, height / 2 + 24);
    }
  }
}

export class Game {
  private readonly engine: Engine;

  constructor(canvas: HTMLCanvasElement, config?: Partial<GameConfig>) {
    const width = config?.width ?? 960;
    const height = config?.height ?? 540;
    const parchment = createParchmentCanvas(width, height);

    this.engine = new Engine(canvas, {
      width,
      height,
      backgroundColor: config?.backgroundColor ?? '#e6cf9e'
    });

    this.engine.registerScene('title', new TitleScene(parchment));
    this.engine.registerScene('play', new PlayScene(parchment));
  }

  start(): void {
    this.engine.start('title');
  }

  stop(): void {
    this.engine.stop();
  }
}
