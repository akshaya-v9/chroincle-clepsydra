export interface TutorialState {
  level: number;
  hasMoved: boolean;
  hasJumped: boolean;
  ringsAligned: boolean;
  sealsCollected: number;
}

export class TutorialRoom {
  render(ctx: CanvasRenderingContext2D, state: TutorialState, width: number): void {
    // Only display guided cues on Folio I (the tutorial room)
    if (state.level !== 1) return;

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'italic 12px Georgia, serif';

    if (!state.hasMoved) {
      this.drawCallout(ctx, width / 2, 412, 'A / D  or  ← / →  to walk');
    } else if (!state.hasJumped) {
      this.drawCallout(ctx, 215, 376, 'W / Space  to jump (×2)');
    }

    if (state.sealsCollected === 0) {
      this.drawCallout(ctx, 215, 282, 'Collect wax seals');
    }

    if (!state.ringsAligned && state.sealsCollected >= 1) {
      this.drawCallout(ctx, width / 2, 162, 'Press Q / E to align rings');
    }

    ctx.restore();
  }

  private drawCallout(ctx: CanvasRenderingContext2D, x: number, y: number, text: string): void {
    const padX = 8;
    const textW = ctx.measureText(text).width;
    const w = textW + padX * 2;
    const h = 20;

    ctx.fillStyle = 'rgba(244, 232, 200, 0.82)';
    ctx.strokeStyle = 'rgba(138, 102, 46, 0.55)';
    ctx.lineWidth = 1;
    ctx.fillRect(x - w / 2, y - h / 2, w, h);
    ctx.strokeRect(x - w / 2, y - h / 2, w, h);

    ctx.fillStyle = '#4a2e18';
    ctx.fillText(text, x, y + 0.5);
  }
}
