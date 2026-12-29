export class HUD {
  renderBottomBar(ctx: CanvasRenderingContext2D, width: number, height: number, ringsAligned: boolean): void {
    const barY = height - 42;

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(92, 59, 30, 0.78)';
    ctx.font = 'italic 12px Georgia, serif';

    const ringHint = ringsAligned ? 'Rings Locked' : 'Q / E Align Rings';
    ctx.fillText(
      `A / D Move   •   W / Space Jump (×2)   •   S Drop   •   ${ringHint}   •   Esc / P Pause   •   R Reset`,
      width / 2,
      barY
    );
    ctx.restore();
  }

  renderStatusBadge(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    label: string,
    active: boolean
  ): void {
    ctx.save();
    ctx.font = 'italic 11px Georgia, serif';
    const textW = ctx.measureText(label).width;
    const padX = 10;
    const w = textW + padX * 2;
    const h = 20;

    ctx.fillStyle = active ? 'rgba(218, 174, 72, 0.25)' : 'rgba(116, 86, 52, 0.12)';
    ctx.strokeStyle = active ? 'rgba(180, 134, 48, 0.85)' : 'rgba(92, 59, 30, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);

    ctx.fillStyle = active ? '#5c3b1e' : 'rgba(92, 59, 30, 0.7)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w / 2, y + h / 2 + 0.5);
    ctx.restore();
  }

  renderOverlayCard(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    title: string,
    subtitle: string,
    borderColor = 'rgba(72, 46, 22, 0.78)',
    titleColor = '#3b2412'
  ): void {
    const cardW = 360;
    const cardH = 132;
    const cx = width / 2 - cardW / 2;
    const cy = height / 2 - cardH / 2;

    ctx.save();
    ctx.fillStyle = 'rgba(42, 26, 12, 0.48)';
    ctx.fillRect(0, 0, width, height);

    // Parchment card
    ctx.fillStyle = '#efe0bc';
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 2;
    ctx.fillRect(cx, cy, cardW, cardH);
    ctx.strokeRect(cx, cy, cardW, cardH);

    // Inner gold hairline rule
    ctx.strokeStyle = 'rgba(180, 136, 58, 0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(cx + 6, cy + 6, cardW - 12, cardH - 12);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = titleColor;
    ctx.font = 'bold 28px Georgia, serif';
    ctx.fillText(title, width / 2, height / 2 - 14);

    ctx.fillStyle = '#6c4726';
    ctx.font = 'italic 15px Georgia, serif';
    ctx.fillText(subtitle, width / 2, height / 2 + 24);
    ctx.restore();
  }
}
