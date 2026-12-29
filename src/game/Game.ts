import { Engine } from '../engine';
import type { EngineContext, Scene } from '../engine';
import { SoundFX } from './Audio';
import { ClepsydraMechanism } from './ClepsydraMechanism';
import { Environment } from './Environment';
import { Feedback } from './Feedback';
import { GearTrain } from './GearTrain';
import { HUD } from './HUD';
import { InkHazard } from './InkHazard';
import { createParchmentCanvas } from './parchment';
import { Player } from './Player';
import { PuzzleRings } from './PuzzleRings';
import { TimedGate } from './TimedGate';
import { TutorialRoom } from './TutorialRoom';
import { WaterMeter } from './WaterMeter';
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
  private waterMeter = new WaterMeter();
  private gates: TimedGate[] = [];
  private gearTrain = new GearTrain(960, 540);
  private puzzleRings = new PuzzleRings(480, 232);
  private inkHazard = new InkHazard();
  private hud = new HUD();
  private feedback = new Feedback();
  private sfx = new SoundFX();
  private tutorial = new TutorialRoom();
  private unsealedPlayed = false;
  private hasMoved = false;
  private hasJumped = false;

  constructor(private readonly parchment: HTMLCanvasElement) {}

  setTimerDuration(seconds: number): void {
    this.waterMeter.setDuration(seconds);
    this.feedback.spawn(480, 120, `Timer set to ${seconds}s`, '#5c3b1e', 1.3);
  }

  enter(engine: EngineContext): void {
    this.paused = false;
    this.environment = new Environment(engine.width, engine.height);
    this.player = new Player(engine.width / 2, engine.height - 96);
    this.mechanism = new ClepsydraMechanism();
    this.waterMeter = new WaterMeter();
    this.gearTrain = new GearTrain(engine.width, engine.height);
    this.puzzleRings = new PuzzleRings(engine.width / 2, 232);
    this.inkHazard = new InkHazard();
    this.feedback = new Feedback();
    this.unsealedPlayed = false;
    this.hasMoved = false;
    this.hasJumped = false;
    this.sfx.unlock();
    this.gates = [
      new TimedGate({ x: 355, y: 368, w: 22, h: 98, phaseOffset: 0 }),
      new TimedGate({ x: 583, y: 368, w: 22, h: 98, phaseOffset: 3.0 })
    ];
  }

  update(dt: number, engine: EngineContext): void {
    const pausePressed = engine.input.wasPressed('Escape') || engine.input.wasPressed('KeyP');
    const resumePressed = pausePressed || engine.input.wasPressed('Enter');

    if (!this.paused && pausePressed) {
      this.paused = true;
    } else if (this.paused && resumePressed) {
      this.paused = false;
    }

    if (!this.paused || engine.input.wasPressed('KeyR')) {
      const advancePressed =
        this.mechanism.isUnlocked() &&
        (engine.input.wasPressed('Enter') || engine.input.wasPressed('Space'));

      if (engine.input.wasPressed('KeyR') || advancePressed) {
        this.paused = false;
        this.feedback.reset();
        if (this.mechanism.isUnlocked()) {
          if (this.waterMeter.getLevel() >= 2) {
            this.waterMeter.reset(1);
            this.hasMoved = false;
            this.hasJumped = false;
            this.feedback.spawn(engine.width / 2, 120, 'New Chronicle', '#946b28', 1.5);
          } else {
            this.waterMeter.advanceLevel();
            this.feedback.spawn(engine.width / 2, 120, `Folio ${this.waterMeter.getLevel()}`, '#5c3b1e', 1.5);
          }
        } else {
          this.waterMeter.reset(this.waterMeter.getLevel());
          this.feedback.spawn(engine.width / 2, 120, 'Folio Reset', '#7e2d24', 1.2);
        }
        this.mechanism.reset();
        this.puzzleRings.reset();
        this.inkHazard.reset();
        for (const gate of this.gates) {
          gate.setForcedOpen(false);
        }
        this.unsealedPlayed = false;
        this.player = new Player(engine.width / 2, engine.height - 96);
      }

      if (engine.input.wasPressed('KeyM')) {
        const muted = this.sfx.toggleMute();
        this.feedback.spawn(engine.width / 2, 120, muted ? 'Sound Muted' : 'Sound On', '#5c3b1e', 1.0);
      }

      const active = !this.mechanism.isUnlocked() && !this.waterMeter.isEmpty();
      this.environment.update(dt);
      this.waterMeter.update(dt, active);
      this.feedback.update(dt);
      this.gearTrain.update(
        dt,
        this.waterMeter.getWaterRatio(),
        active,
        this.waterMeter.getLevel() >= 2
      );

      if (!this.puzzleRings.isAligned() && (engine.input.wasPressed('KeyQ') || engine.input.wasPressed('KeyE'))) {
        this.sfx.playRingClick();
      }
      if (this.puzzleRings.update(dt, engine.input)) {
        this.waterMeter.addWater(0.25);
        this.gearTrain.impulse(4.0);
        for (const gate of this.gates) {
          gate.setForcedOpen(true);
        }
        this.sfx.playRingAlign();
        this.feedback.spawn(engine.width / 2, 155, 'Astrolabe Aligned! Gates Opened', '#946b28', 1.9);
      }
      for (const gate of this.gates) {
        gate.update(dt);
      }

      if (!this.waterMeter.isEmpty()) {
        if (engine.input.getHorizontalAxis() !== 0) {
          this.hasMoved = true;
        }
        if (
          engine.input.wasPressed('Space') ||
          engine.input.wasPressed('ArrowUp') ||
          engine.input.wasPressed('KeyW')
        ) {
          this.hasJumped = true;
          this.sfx.playJump();
        }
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
        for (const gate of this.gates) {
          gate.resolveCollision(this.player);
        }
        const collected = this.mechanism.update(dt, this.player.getAABB());
        if (collected) {
          this.waterMeter.addWater(0.15);
          this.gearTrain.impulse(2.8);
          this.sfx.playSealCollect();
          this.feedback.spawn(this.player.x, this.player.y - 34, '+15% Water', '#2f6d92', 1.2);
          if (this.mechanism.isUnlocked() && !this.unsealedPlayed) {
            this.unsealedPlayed = true;
            this.sfx.playUnsealed();
          }
        }
        if (active && this.inkHazard.update(dt, this.player, this.waterMeter.getLevel())) {
          this.waterMeter.addWater(-0.12);
          this.sfx.playHurt();
          this.feedback.spawn(this.player.x, this.player.y - 34, '-12% Water', '#8b2f24', 1.2);
        }
      }
    }
  }

  render(engine: EngineContext): void {
    const { ctx, width, height } = engine;
    ctx.drawImage(this.parchment, 0, 0, width, height);

    this.gearTrain.render(ctx);
    this.puzzleRings.render(ctx);
    this.environment.render(ctx, this.waterMeter.getWaterRatio(), this.waterMeter.getLevel());
    this.inkHazard.render(ctx);
    for (const gate of this.gates) {
      gate.render(ctx);
    }
    this.mechanism.render(ctx, width);
    this.tutorial.render(
      ctx,
      {
        level: this.waterMeter.getLevel(),
        hasMoved: this.hasMoved,
        hasJumped: this.hasJumped,
        ringsAligned: this.puzzleRings.isAligned(),
        sealsCollected: this.mechanism.getCollectedCount()
      },
      width
    );
    this.waterMeter.render(ctx);

    this.hud.renderStatusBadge(
      ctx,
      258,
      62,
      this.puzzleRings.isAligned() ? 'Astrolabe Aligned' : 'Astrolabe Unaligned',
      this.puzzleRings.isAligned()
    );
    this.hud.renderBottomBar(ctx, width, height, this.puzzleRings.isAligned());

    this.player.render(ctx);
    this.feedback.render(ctx);

    if (this.mechanism.isUnlocked() && this.waterMeter.getLevel() >= 2) {
      this.hud.renderOverlayCard(
        ctx,
        width,
        height,
        'Chronicle Complete',
        `Folio II sealed in ${this.waterMeter.getElapsedSeconds().toFixed(1)}s  •  Press Enter or R to replay`,
        'rgba(180, 134, 48, 0.92)',
        '#5c3b1e'
      );
    } else if (this.waterMeter.isEmpty() && !this.mechanism.isUnlocked()) {
      this.hud.renderOverlayCard(
        ctx,
        width,
        height,
        'Time Exhausted',
        'Press R to retry this folio',
        'rgba(138, 46, 36, 0.85)',
        '#7e2d24'
      );
    }

    if (this.paused) {
      this.hud.renderOverlayCard(
        ctx,
        width,
        height,
        'Paused',
        'Press Esc, P, or Enter to resume'
      );
    }
  }
}

export class Game {
  private readonly engine: Engine;

  private playScene: PlayScene;

  constructor(canvas: HTMLCanvasElement, config?: Partial<GameConfig>) {
    const width = config?.width ?? 960;
    const height = config?.height ?? 540;
    const parchment = createParchmentCanvas(width, height);

    this.engine = new Engine(canvas, {
      width,
      height,
      backgroundColor: config?.backgroundColor ?? '#e6cf9e'
    });

    this.playScene = new PlayScene(parchment);
    this.engine.registerScene('title', new TitleScene(parchment));
    this.engine.registerScene('play', this.playScene);

    this.bindUIControls();
  }

  private bindUIControls(): void {
    const startBtn = document.getElementById('btn-start');
    const restartBtn = document.getElementById('btn-restart');
    const timerBtn = document.getElementById('btn-timer-set');
    const timerSelect = document.getElementById('timer-select') as HTMLSelectElement | null;

    startBtn?.addEventListener('click', () => {
      this.engine.switchScene('play');
    });

    restartBtn?.addEventListener('click', () => {
      this.engine.switchScene('play');
    });

    timerBtn?.addEventListener('click', () => {
      const secs = Number(timerSelect?.value ?? 45);
      if (Number.isFinite(secs) && secs >= 10) {
        this.playScene.setTimerDuration(secs);
      }
    });
  }

  start(): void {
    this.engine.start('title');
  }

  stop(): void {
    this.engine.stop();
  }
}
