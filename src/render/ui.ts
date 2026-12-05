/** Utilitários de desenho de interface. */

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function inRect(px: number, py: number, r: Rect): boolean {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

export function roundRect(ctx: CanvasRenderingContext2D, r: Rect, radius: number): void {
  ctx.beginPath();
  ctx.roundRect(r.x, r.y, r.w, r.h, radius);
}

export function panel(ctx: CanvasRenderingContext2D, r: Rect, fill = 'rgba(4,18,38,0.82)', stroke = 'rgba(120,200,255,0.35)'): void {
  roundRect(ctx, r, 10);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

export function bar(
  ctx: CanvasRenderingContext2D,
  r: Rect,
  ratio: number,
  color: string,
  back = 'rgba(0,0,0,0.55)',
): void {
  roundRect(ctx, r, r.h / 2);
  ctx.fillStyle = back;
  ctx.fill();
  const w = Math.max(0, Math.min(1, ratio)) * r.w;
  if (w > 0) {
    roundRect(ctx, { ...r, w: Math.max(w, r.h) }, r.h / 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
}

export function text(
  ctx: CanvasRenderingContext2D,
  str: string,
  x: number,
  y: number,
  opts: { size?: number; color?: string; align?: CanvasTextAlign; weight?: string; shadow?: boolean } = {},
): void {
  ctx.font = `${opts.weight ?? '600'} ${opts.size ?? 14}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = opts.align ?? 'left';
  ctx.textBaseline = 'middle';
  if (opts.shadow !== false) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillText(str, x + 1, y + 1.5);
  }
  ctx.fillStyle = opts.color ?? '#e8f6ff';
  ctx.fillText(str, x, y);
}

/** Quebra o texto em linhas que cabem em `maxWidth`. */
export function wrap(ctx: CanvasRenderingContext2D, str: string, maxWidth: number, size: number): string[] {
  ctx.font = `500 ${size}px "Segoe UI", system-ui, sans-serif`;
  const words = str.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}
