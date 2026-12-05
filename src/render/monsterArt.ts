import type { MonsterLook } from '../core/types';

/**
 * Desenho procedural das criaturas. Cada forma é desenhada virada para a
 * direita em um espaço de ~100x100 centrado na origem; o chamador escala e
 * espelha conforme o lado.
 */
export function drawMonster(
  ctx: CanvasRenderingContext2D,
  look: MonsterLook,
  x: number,
  y: number,
  size: number,
  time: number,
  facing: 1 | -1,
): void {
  ctx.save();
  ctx.translate(x, y + Math.sin(time * 2 + x) * size * 0.04);
  ctx.scale((size / 100) * facing, size / 100);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const draw = SHAPES[look.shape];
  draw(ctx, look, time);
  ctx.restore();
}

type ShapeFn = (ctx: CanvasRenderingContext2D, look: MonsterLook, t: number) => void;

function eye(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, glow?: string): void {
  if (glow) {
    ctx.shadowColor = glow;
    ctx.shadowBlur = 12;
  }
  ctx.fillStyle = glow ?? '#fff';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#0b0f1a';
  ctx.beginPath();
  ctx.arc(x + r * 0.25, y, r * 0.55, 0, Math.PI * 2);
  ctx.fill();
}

function outline(ctx: CanvasRenderingContext2D): void {
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 3;
  ctx.stroke();
}

const SHAPES: Record<MonsterLook['shape'], ShapeFn> = {
  shark(ctx, look, t) {
    const tail = Math.sin(t * 6) * 6;
    // cauda
    ctx.fillStyle = look.primary;
    ctx.beginPath();
    ctx.moveTo(-38, 0);
    ctx.lineTo(-62, -24 + tail);
    ctx.lineTo(-54, 2);
    ctx.lineTo(-62, 22 + tail);
    ctx.closePath();
    ctx.fill();
    outline(ctx);
    // barbatana dorsal
    ctx.beginPath();
    ctx.moveTo(-8, -18);
    ctx.lineTo(4, -44);
    ctx.lineTo(16, -16);
    ctx.closePath();
    ctx.fill();
    outline(ctx);
    // corpo
    ctx.beginPath();
    ctx.moveTo(-42, 0);
    ctx.quadraticCurveTo(-10, -26, 30, -12);
    ctx.quadraticCurveTo(52, -6, 56, 2);
    ctx.quadraticCurveTo(40, 18, 0, 18);
    ctx.quadraticCurveTo(-28, 16, -42, 0);
    ctx.fill();
    outline(ctx);
    // barriga
    ctx.fillStyle = look.secondary;
    ctx.beginPath();
    ctx.moveTo(-30, 6);
    ctx.quadraticCurveTo(10, 22, 50, 4);
    ctx.quadraticCurveTo(10, 12, -30, 6);
    ctx.fill();
    // serra
    ctx.fillStyle = '#d8dde6';
    ctx.beginPath();
    ctx.moveTo(52, -2);
    ctx.lineTo(84, -1);
    ctx.lineTo(84, 3);
    ctx.lineTo(52, 4);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 5; i++) {
      const sx = 56 + i * 6;
      ctx.beginPath();
      ctx.moveTo(sx, -1);
      ctx.lineTo(sx + 2, -6);
      ctx.lineTo(sx + 4, -1);
      ctx.moveTo(sx, 3);
      ctx.lineTo(sx + 2, 8);
      ctx.lineTo(sx + 4, 3);
      ctx.fill();
    }
    // guelras
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(18 + i * 5, -6);
      ctx.lineTo(16 + i * 5, 6);
      ctx.stroke();
    }
    eye(ctx, 38, -5, 4);
  },

  jelly(ctx, look, t) {
    // tentáculos
    ctx.strokeStyle = look.secondary;
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      const bx = -26 + i * 10.5;
      ctx.beginPath();
      ctx.moveTo(bx, 4);
      for (let s = 1; s <= 6; s++) {
        ctx.lineTo(bx + Math.sin(t * 3 + i + s * 0.8) * 5, 4 + s * 9);
      }
      ctx.stroke();
    }
    // sino
    const pulse = 1 + Math.sin(t * 3) * 0.05;
    ctx.save();
    ctx.scale(1 / pulse, pulse);
    ctx.shadowColor = look.primary;
    ctx.shadowBlur = 25;
    const grad = ctx.createRadialGradient(0, -14, 4, 0, -10, 42);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.5, look.primary);
    grad.addColorStop(1, look.secondary);
    ctx.fillStyle = grad;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.moveTo(-36, 6);
    ctx.bezierCurveTo(-38, -46, 38, -46, 36, 6);
    for (let i = 0; i < 6; i++) {
      const x0 = 36 - i * 12;
      ctx.quadraticCurveTo(x0 - 6, 12, x0 - 12, 6);
    }
    ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 1;
    eye(ctx, -9, -12, 4);
    eye(ctx, 9, -12, 4);
  },

  nautilus(ctx, look, t) {
    // tentáculos
    ctx.strokeStyle = look.secondary;
    ctx.lineWidth = 4;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(26, 4 + i * 4);
      ctx.quadraticCurveTo(44, 8 + i * 6 + Math.sin(t * 4 + i) * 4, 52, 14 + i * 7);
      ctx.stroke();
    }
    // concha espiral
    ctx.fillStyle = look.primary;
    ctx.beginPath();
    ctx.arc(-4, 0, 38, 0, Math.PI * 2);
    ctx.fill();
    outline(ctx);
    ctx.strokeStyle = look.secondary;
    ctx.lineWidth = 5;
    ctx.beginPath();
    for (let a = 0; a < Math.PI * 5; a += 0.15) {
      const r = 34 * Math.exp(-a * 0.18);
      const px = -4 + Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (a === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    // listras
    ctx.strokeStyle = 'rgba(138,90,60,0.6)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + i * 0.5;
      ctx.beginPath();
      ctx.moveTo(-4 + Math.cos(a) * 20, Math.sin(a) * 20);
      ctx.lineTo(-4 + Math.cos(a) * 37, Math.sin(a) * 37);
      ctx.stroke();
    }
    // cabeça
    ctx.fillStyle = look.secondary;
    ctx.beginPath();
    ctx.ellipse(28, 4, 14, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    outline(ctx);
    eye(ctx, 32, -2, 4.5);
  },

  eel(ctx, look, t) {
    ctx.strokeStyle = look.primary;
    ctx.lineWidth = 16;
    ctx.beginPath();
    for (let i = 0; i <= 20; i++) {
      const px = -60 + i * 5.2;
      const py = Math.sin(t * 5 - i * 0.5) * 12 * (1 - i / 26);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    // faixa elétrica
    ctx.strokeStyle = look.secondary;
    ctx.lineWidth = 3;
    ctx.shadowColor = look.secondary;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    for (let i = 0; i <= 20; i++) {
      const px = -60 + i * 5.2;
      const py = Math.sin(t * 5 - i * 0.5) * 12 * (1 - i / 26) + (i % 2 ? -3 : 3);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.shadowBlur = 0;
    // cabeça
    ctx.fillStyle = look.primary;
    ctx.beginPath();
    ctx.ellipse(48, 0, 16, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    outline(ctx);
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(52, 5);
    ctx.lineTo(63, 3);
    ctx.stroke();
    eye(ctx, 54, -3, 3.5, look.secondary);
  },

  crab(ctx, look, t) {
    const claw = Math.sin(t * 4) * 0.15;
    // pernas
    ctx.strokeStyle = look.primary;
    ctx.lineWidth = 5;
    for (let i = 0; i < 3; i++) {
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(s * 18, 8);
        ctx.lineTo(s * (34 + i * 6), 18 + i * 3);
        ctx.lineTo(s * (40 + i * 6), 36);
        ctx.stroke();
      }
    }
    // pinças
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(s * 30, -14);
      ctx.rotate(s * (claw - 0.3));
      ctx.fillStyle = look.primary;
      ctx.beginPath();
      ctx.ellipse(s * 14, -10, 14, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      outline(ctx);
      ctx.fillStyle = '#1a0d08';
      ctx.beginPath();
      ctx.moveTo(s * 18, -10);
      ctx.lineTo(s * 30, -6);
      ctx.lineTo(s * 18, -4);
      ctx.fill();
      ctx.restore();
    }
    // carapaça com brasas
    const grad = ctx.createLinearGradient(0, -24, 0, 20);
    grad.addColorStop(0, look.secondary);
    grad.addColorStop(1, look.primary);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 34, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    outline(ctx);
    ctx.fillStyle = '#ffe28a';
    ctx.shadowColor = '#ff8a00';
    ctx.shadowBlur = 10;
    for (const [cx, cy] of [
      [-12, -8],
      [6, -12],
      [16, 2],
      [-4, 6],
    ]) {
      ctx.globalAlpha = 0.6 + Math.sin(t * 5 + cx) * 0.4;
      ctx.beginPath();
      ctx.arc(cx, cy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
    // olhos em hastes
    ctx.strokeStyle = look.primary;
    ctx.lineWidth = 3;
    for (const ex of [-8, 8]) {
      ctx.beginPath();
      ctx.moveTo(ex, -18);
      ctx.lineTo(ex + 2, -30);
      ctx.stroke();
      eye(ctx, ex + 2, -32, 4);
    }
  },

  ray(ctx, look, t) {
    const flap = Math.sin(t * 3) * 10;
    // cauda
    ctx.strokeStyle = look.primary;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-30, 0);
    ctx.quadraticCurveTo(-60, Math.sin(t * 4) * 10, -82, 4);
    ctx.stroke();
    ctx.fillStyle = '#e8ff9a';
    ctx.beginPath();
    ctx.moveTo(-82, 4);
    ctx.lineTo(-92, 0);
    ctx.lineTo(-84, 10);
    ctx.fill();
    // corpo (asas)
    const grad = ctx.createRadialGradient(10, 0, 4, 0, 0, 60);
    grad.addColorStop(0, look.secondary);
    grad.addColorStop(1, look.primary);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(40, 0);
    ctx.quadraticCurveTo(20, -30 - flap, -10, -48 - flap);
    ctx.quadraticCurveTo(-18, -14, -34, 0);
    ctx.quadraticCurveTo(-18, 14, -10, 40 + flap * 0.5);
    ctx.quadraticCurveTo(20, 22, 40, 0);
    ctx.fill();
    outline(ctx);
    // manchas
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (const [sx, sy] of [
      [-2, -20],
      [8, 14],
      [-14, 6],
    ]) {
      ctx.beginPath();
      ctx.arc(sx, sy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    eye(ctx, 26, -6, 3.5);
    eye(ctx, 26, 6, 3.5);
  },

  octopus(ctx, look, t) {
    // tentáculos
    ctx.strokeStyle = look.primary;
    ctx.lineWidth = 8;
    for (let i = 0; i < 6; i++) {
      const bx = -22 + i * 9;
      ctx.beginPath();
      ctx.moveTo(bx, 10);
      ctx.bezierCurveTo(
        bx - 10 + Math.sin(t * 3 + i) * 8,
        30,
        bx + 12 + Math.cos(t * 3 + i) * 8,
        40,
        bx + Math.sin(t * 2 + i) * 14,
        50,
      );
      ctx.stroke();
    }
    // ventosas
    ctx.fillStyle = look.secondary;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(-22 + i * 9, 22, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    // manto
    const grad = ctx.createRadialGradient(-6, -26, 4, 0, -10, 44);
    grad.addColorStop(0, look.secondary);
    grad.addColorStop(1, look.primary);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, -14, 32, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    outline(ctx);
    // tinta ao redor
    ctx.fillStyle = 'rgba(20,0,40,0.25)';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(-40 + Math.sin(t + i) * 6, -30 + i * 14, 8 + i, 0, Math.PI * 2);
      ctx.fill();
    }
    eye(ctx, -6, -6, 5, '#ffd84a');
    eye(ctx, 14, -6, 5, '#ffd84a');
  },

  fish(ctx, look, t) {
    // isca luminosa
    const glow = 0.6 + Math.sin(t * 4) * 0.4;
    ctx.strokeStyle = look.primary;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(14, -28);
    ctx.quadraticCurveTo(40, -70, 58, -40);
    ctx.stroke();
    ctx.shadowColor = look.secondary;
    ctx.shadowBlur = 25 * glow;
    ctx.fillStyle = look.secondary;
    ctx.beginPath();
    ctx.arc(58, -38, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    // cauda
    const tail = Math.sin(t * 5) * 6;
    ctx.fillStyle = look.primary;
    ctx.beginPath();
    ctx.moveTo(-34, 0);
    ctx.lineTo(-60, -20 + tail);
    ctx.lineTo(-60, 20 + tail);
    ctx.closePath();
    ctx.fill();
    outline(ctx);
    // corpo
    ctx.beginPath();
    ctx.ellipse(0, 0, 42, 32, 0, 0, Math.PI * 2);
    ctx.fill();
    outline(ctx);
    // boca com dentes
    ctx.fillStyle = '#0a0a12';
    ctx.beginPath();
    ctx.moveTo(42, -4);
    ctx.quadraticCurveTo(20, 6, 40, 22);
    ctx.lineTo(46, 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f2f2f2';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(36 - i * 2, 0 + i * 5);
      ctx.lineTo(42 - i * 2, 2 + i * 5);
      ctx.lineTo(37 - i * 2, 4 + i * 5);
      ctx.fill();
    }
    // pintas bioluminescentes
    ctx.fillStyle = look.secondary;
    ctx.globalAlpha = glow;
    for (const [sx, sy] of [
      [-20, 10],
      [-8, 16],
      [4, 20],
      [-26, -6],
    ]) {
      ctx.beginPath();
      ctx.arc(sx, sy, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    eye(ctx, 18, -12, 6, '#d7fbff');
  },
};
