import { Input } from './Input';
import type { GameConfig, GameScreen } from './types';

export class Game {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly input = new Input();
  private readonly config: GameConfig;
  private rafId: number | null = null;
  private lastTime = 0;
  private screen: GameScreen = 'title';
  private elapsed = 0;
  private startPressed = false;
  private pausePressed = false;

  constructor(private readonly canvas: HTMLCanvasElement, config?: Partial<GameConfig>) {
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D rendering context.');
    }

    this.ctx = ctx;
    this.config = {
      width: 960,
      height: 540,
      backgroundColor: '#0f1621',
      ...config
    };

    this.handleResize();
    window.addEventListener('resize', this.handleResize);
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
    window.removeEventListener('resize', this.handleResize);
    this.input.dispose();
  }

  setScreen(screen: GameScreen): void {
    this.screen = screen;
  }

  getScreen(): GameScreen {
    return this.screen;
  }

  private handleResize = (): void => {
    const { width: logicalW, height: logicalH } = this.config;
    const parent = this.canvas.parentElement;
    const availW = Math.max(320, (parent?.clientWidth ?? window.innerWidth) - 32);
    const availH = Math.max(180, (parent?.clientHeight ?? window.innerHeight) - 32);

    const scale = Math.min(availW / logicalW, availH / logicalH);
    const cssW = Math.floor(logicalW * scale);
    const cssH = Math.floor(logicalH * scale);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.style.width = `${cssW}px`;
    this.canvas.style.height = `${cssH}px`;
    this.canvas.width = Math.floor(logicalW * dpr);
    this.canvas.height = Math.floor(logicalH * dpr);

    // Draw using logical coordinates (960×540) scaled cleanly for HiDPI displays.
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  private loop = (now: number): void => {
    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;

    this.update(dt);
    this.render();

    this.rafId = requestAnimationFrame(this.loop);
  };

  private update(dt: number): void {
    this.elapsed += dt;

    const enterDown = this.input.isDown('Enter') || this.input.isDown('Space');
    const pauseDown = this.input.isDown('Escape') || this.input.isDown('KeyP');

    if (this.screen === 'title' && enterDown && !this.startPressed) {
      this.screen = 'playing';
    } else if (this.screen === 'playing' && pauseDown && !this.pausePressed) {
      this.screen = 'paused';
    } else if (this.screen === 'paused' && (pauseDown || enterDown) && !this.pausePressed && !this.startPressed) {
      this.screen = 'playing';
    }

    this.startPressed = enterDown;
    this.pausePressed = pauseDown;
  }

  private render(): void {
    const { width, height, backgroundColor } = this.config;
    const ctx = this.ctx;

    // Background
    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0, 0, width, height);

    // Subtle decorative frame
    ctx.strokeStyle = 'rgba(201, 169, 106, 0.22)';
    ctx.lineWidth = 1;
    ctx.strokeRect(20, 20, width - 40, height - 40);

    if (this.screen === 'title') {
      this.renderTitleScreen();
    } else if (this.screen === 'playing') {
      this.renderPlayingScreen();
    } else {
      this.renderPlayingScreen();
      this.renderPausedOverlay();
    }
  }

  private renderTitleScreen(): void {
    const { width, height } = this.config;
    const ctx = this.ctx;
    const pulse = 0.6 + 0.4 * Math.sin(this.elapsed * 3);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = '#c9a96a';
    ctx.font = '600 44px Georgia, serif';
    ctx.fillText('Chronicle Clepsydra', width / 2, height / 2 - 28);

    ctx.fillStyle = '#9aa8ba';
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText('960 × 540 logical canvas • HiDPI ready', width / 2, height / 2 + 16);

    ctx.fillStyle = `rgba(230, 237, 243, ${pulse.toFixed(2)})`;
    ctx.font = '500 18px system-ui, sans-serif';
    ctx.fillText('Press Enter or Space to Start', width / 2, height / 2 + 78);
  }

  private renderPlayingScreen(): void {
    const { width, height } = this.config;
    const ctx = this.ctx;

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
  }

  private renderPausedOverlay(): void {
    const { width, height } = this.config;
    const ctx = this.ctx;

    ctx.fillStyle = 'rgba(7, 9, 14, 0.62)';
    ctx.fillRect(0, 0, width, height);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#e6edf3';
    ctx.font = '600 32px Georgia, serif';
    ctx.fillText('Paused', width / 2, height / 2 - 14);

    ctx.fillStyle = '#9aa8ba';
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText('Press Esc, P, or Enter to resume', width / 2, height / 2 + 24);
  }
}
