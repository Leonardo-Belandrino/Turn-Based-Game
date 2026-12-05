import { ENEMY_TEAM, PLAYER_TEAM } from './data/monsters';
import { SKILLS } from './data/skills';
import { BattleScene, HEIGHT, WIDTH } from './game/BattleScene';

const canvas = document.getElementById('game') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;

// Resolução interna fixa; o CSS escala para caber na janela.
const dpr = window.devicePixelRatio || 1;
canvas.width = WIDTH * dpr;
canvas.height = HEIGHT * dpr;
ctx.scale(dpr, dpr);

function fit(): void {
  const scale = Math.min(window.innerWidth / WIDTH, window.innerHeight / HEIGHT);
  canvas.style.width = `${WIDTH * scale}px`;
  canvas.style.height = `${HEIGHT * scale}px`;
}
window.addEventListener('resize', fit);
fit();

const scene = new BattleScene({ player: PLAYER_TEAM, enemy: ENEMY_TEAM, skills: SKILLS, enemyPower: 1.2 });

function toLocal(ev: MouseEvent): [number, number] {
  const r = canvas.getBoundingClientRect();
  return [((ev.clientX - r.left) / r.width) * WIDTH, ((ev.clientY - r.top) / r.height) * HEIGHT];
}

canvas.addEventListener('mousemove', (ev) => scene.pointerMove(...toLocal(ev)));
canvas.addEventListener('click', (ev) => scene.click(...toLocal(ev)));
window.addEventListener('keydown', (ev) => scene.key(ev.key));

let last = performance.now();
function frame(now: number): void {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  scene.update(dt);
  scene.render(ctx);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
