/** Cenário subaquático animado: gradiente, raios de luz, bolhas, algas e areia. */
export class UnderwaterBackground {
  private particles: { x: number; y: number; r: number; speed: number; drift: number }[] = [];
  private weeds: { x: number; h: number; color: string; phase: number }[] = [];

  constructor(
    private width: number,
    private height: number,
  ) {
    for (let i = 0; i < 70; i++) {
      this.particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 2.5 + 0.5,
        speed: Math.random() * 18 + 6,
        drift: Math.random() * Math.PI * 2,
      });
    }
    const colors = ['#1f6b4f', '#2a8a5f', '#174d45', '#3c7d3a'];
    for (let i = 0; i < 26; i++) {
      this.weeds.push({
        x: Math.random() * width,
        h: 40 + Math.random() * 110,
        color: colors[i % colors.length],
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  update(dt: number): void {
    for (const p of this.particles) {
      p.y -= p.speed * dt;
      p.drift += dt;
      if (p.y < -10) {
        p.y = this.height + 10;
        p.x = Math.random() * this.width;
      }
    }
  }

  draw(ctx: CanvasRenderingContext2D, time: number): void {
    const { width: w, height: h } = this;
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#0e4d7a');
    grad.addColorStop(0.45, '#08305a');
    grad.addColorStop(1, '#020c1f');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // raios de luz vindos da superfície
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) {
      const x = ((i * 260 + time * 12) % (w + 400)) - 200;
      const alpha = 0.05 + Math.sin(time * 0.6 + i) * 0.025;
      const rg = ctx.createLinearGradient(0, 0, 0, h * 0.8);
      rg.addColorStop(0, `rgba(160,220,255,${alpha})`);
      rg.addColorStop(1, 'rgba(160,220,255,0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 70, 0);
      ctx.lineTo(x + 230, h * 0.8);
      ctx.lineTo(x + 120, h * 0.8);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // rochas distantes
    ctx.fillStyle = 'rgba(4,20,40,0.6)';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.62);
    for (let x = 0; x <= w; x += 80) {
      ctx.lineTo(x, h * 0.6 - Math.abs(Math.sin(x * 0.013)) * 70 - Math.sin(x * 0.004) * 30);
    }
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.fill();

    // areia
    const sand = ctx.createLinearGradient(0, h * 0.72, 0, h);
    sand.addColorStop(0, '#1b3b4a');
    sand.addColorStop(1, '#0a1a24');
    ctx.fillStyle = sand;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.74);
    for (let x = 0; x <= w; x += 40) ctx.lineTo(x, h * 0.74 + Math.sin(x * 0.01) * 8);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.fill();

    // algas
    for (const wd of this.weeds) {
      ctx.strokeStyle = wd.color;
      ctx.lineWidth = 5;
      ctx.beginPath();
      const base = h * 0.76;
      ctx.moveTo(wd.x, base);
      for (let s = 1; s <= 8; s++) {
        const yy = base - (wd.h * s) / 8;
        const xx = wd.x + Math.sin(time * 1.3 + wd.phase + s * 0.5) * s * 1.6;
        ctx.lineTo(xx, yy);
      }
      ctx.stroke();
    }

    // partículas e bolhas
    for (const p of this.particles) {
      ctx.fillStyle = p.r > 2 ? 'rgba(200,240,255,0.35)' : 'rgba(200,240,255,0.18)';
      ctx.beginPath();
      ctx.arc(p.x + Math.sin(p.drift) * 6, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
