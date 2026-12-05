import { chooseAction } from '../core/ai';
import { Battle, type BattleEvent } from '../core/battle';
import { EFFECT_INFO } from '../core/effects';
import { ELEMENT_INFO } from '../core/elements';
import type { MonsterDef, SkillDef, Unit } from '../core/types';
import { UnderwaterBackground } from '../render/background';
import { drawMonster } from '../render/monsterArt';
import { bar, inRect, panel, roundRect, text, wrap, type Rect } from '../render/ui';

export const WIDTH = 1280;
export const HEIGHT = 720;

const PLAYER_POS = [
  { x: 330, y: 215 },
  { x: 175, y: 290 },
  { x: 345, y: 375 },
  { x: 190, y: 450 },
];
const ENEMY_POS = PLAYER_POS.map((p) => ({ x: WIDTH - p.x, y: p.y }));
const MONSTER_SIZE = 82;
const HIT_RADIUS = 58;

interface UnitView {
  displayHp: number;
  shake: number;
  flash: number;
  lunge: number;
  lungeTo: { x: number; y: number } | null;
  fade: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  size: number;
  life: number;
}

interface QueuedEvent {
  event: BattleEvent;
  duration: number;
}

type Phase = 'animating' | 'input' | 'ended';

export interface BattleSetup {
  player: MonsterDef[];
  enemy: MonsterDef[];
  skills: Record<string, SkillDef>;
  enemyPower?: number;
}

/**
 * Cena de batalha: liga o motor puro (`Battle`) à tela.
 * O motor resolve tudo de forma instantânea e devolve eventos; a cena
 * reproduz esses eventos em sequência com animações.
 */
export class BattleScene {
  private battle!: Battle;
  private views = new Map<string, UnitView>();
  private queue: QueuedEvent[] = [];
  private queueTimer = 0;
  private phase: Phase = 'animating';
  private floating: FloatingText[] = [];
  private log: { text: string; color: string }[] = [];
  private selectedSkill: string | null = null;
  private hoverSkill: string | null = null;
  private hoverUnit: string | null = null;
  private auto = false;
  private speed = 1;
  private time = 0;
  private bg = new UnderwaterBackground(WIDTH, HEIGHT);
  private skillButtons: { id: string; rect: Rect }[] = [];
  private readonly autoButton: Rect = { x: WIDTH - 230, y: 14, w: 100, h: 34 };
  private readonly speedButton: Rect = { x: WIDTH - 120, y: 14, w: 100, h: 34 };

  constructor(private setup: BattleSetup) {
    this.start();
  }

  start(): void {
    this.battle = new Battle(this.setup.player, this.setup.enemy, {
      skills: this.setup.skills,
      enemyPower: this.setup.enemyPower,
    });
    this.views.clear();
    for (const u of this.battle.units) {
      this.views.set(u.uid, { displayHp: u.hp, shake: 0, flash: 0, lunge: 0, lungeTo: null, fade: 1 });
    }
    this.queue = [];
    this.floating = [];
    this.log = [];
    this.selectedSkill = null;
    this.phase = 'animating';
    this.addLog('A batalha nas profundezas começou!', '#9fe3ff');
  }

  // ------------------------------------------------------------------ update

  update(dtReal: number): void {
    const dt = dtReal * this.speed;
    this.time += dtReal;
    this.bg.update(dtReal);

    for (const v of this.views.values()) {
      v.shake = Math.max(0, v.shake - dt * 3);
      v.flash = Math.max(0, v.flash - dt * 4);
      v.lunge = Math.max(0, v.lunge - dt * 2.4);
    }
    for (const u of this.battle.units) {
      const v = this.views.get(u.uid)!;
      if (!u.alive && v.displayHp <= 0) v.fade = Math.max(0.25, v.fade - dt * 1.5);
    }
    for (const f of this.floating) {
      f.life -= dt;
      f.y -= dt * 40;
    }
    this.floating = this.floating.filter((f) => f.life > 0);

    // Ligar o automático no meio da escolha devolve o turno para a IA.
    if (this.phase === 'input' && this.auto) this.phase = 'animating';
    if (this.phase !== 'animating') return;

    this.queueTimer -= dt;
    while (this.queueTimer <= 0) {
      const next = this.queue.shift();
      if (!next) break;
      this.playEvent(next.event);
      this.queueTimer += next.duration;
    }
    if (this.queue.length === 0 && this.queueTimer <= 0) this.advance();
  }

  /** Decide o próximo passo quando não há mais animações pendentes. */
  private advance(): void {
    const b = this.battle;
    if (b.winner) {
      this.phase = 'ended';
      return;
    }
    if (!b.activeUnit) {
      this.enqueue(b.nextTurn());
      return;
    }
    const unit = b.activeUnit;
    if (unit.side === 'player' && !this.auto) {
      this.phase = 'input';
      this.selectedSkill = unit.def.skills.find((id) => b.canUse(unit, id)) ?? null;
      return;
    }
    const d = chooseAction(b, unit);
    this.queueTimer = 0.35;
    this.enqueue(b.act(d.skillId, d.targetUid));
  }

  private enqueue(events: BattleEvent[]): void {
    for (const e of events) this.queue.push({ event: e, duration: eventDuration(e) });
  }

  private playerAct(targetUid?: string): void {
    const unit = this.battle.activeUnit;
    if (!unit || !this.selectedSkill) return;
    this.phase = 'animating';
    this.queueTimer = 0;
    this.enqueue(this.battle.act(this.selectedSkill, targetUid));
    this.selectedSkill = null;
  }

  // ------------------------------------------------------- eventos → visual

  private playEvent(e: BattleEvent): void {
    const b = this.battle;
    switch (e.type) {
      case 'turnStart':
        break;
      case 'turnSkipped': {
        const u = b.getUnit(e.unit);
        this.float(u, 'Atordoado!', '#f2d64b', 18);
        this.addLog(`${u.def.name} está atordoado e perde o turno.`, '#f2d64b');
        break;
      }
      case 'skillUsed': {
        const u = b.getUnit(e.unit);
        const skill = b.getSkill(e.skill);
        const v = this.views.get(u.uid)!;
        v.lunge = 1;
        v.lungeTo = e.target ? this.posOf(b.getUnit(e.target)) : null;
        const tName = e.target && e.target !== u.uid ? ` em ${b.getUnit(e.target).def.name}` : '';
        this.addLog(`${u.def.name} usou ${skill.name}${tName}.`, u.side === 'player' ? '#bfe8ff' : '#ffc6b8');
        break;
      }
      case 'damage': {
        const t = b.getUnit(e.target);
        const v = this.views.get(t.uid)!;
        v.displayHp = Math.max(0, v.displayHp - e.amount);
        v.shake = 1;
        v.flash = 1;
        let color = '#ffffff';
        let label = `${e.amount}`;
        if (e.cause === 'poison') color = '#d78bff';
        if (e.crit) {
          color = '#ffd84a';
          label = `${e.amount}!`;
        }
        if (e.glancing) color = '#9fb4c8';
        this.float(t, label, color, e.crit ? 26 : 20);
        if (e.crit) this.float(t, 'CRÍTICO', '#ffd84a', 13, -26);
        else if (e.glancing) this.float(t, 'DE RASPÃO', '#9fb4c8', 12, -24);
        else if (e.matchup === 'advantage') this.float(t, 'VANTAGEM', '#7dffb2', 12, -24);
        break;
      }
      case 'heal': {
        const t = b.getUnit(e.target);
        const v = this.views.get(t.uid)!;
        v.displayHp = Math.min(t.maxHp, v.displayHp + e.amount);
        if (e.amount > 0) this.float(t, `+${e.amount}`, '#7dff8a', 20);
        break;
      }
      case 'effectApplied': {
        const t = b.getUnit(e.target);
        const info = EFFECT_INFO[e.effect];
        this.float(t, info.short, info.color, 14, -40);
        break;
      }
      case 'effectResisted':
        this.float(b.getUnit(e.target), 'RESISTIU', '#c8d8e8', 14, -40);
        break;
      case 'cleansed':
        this.float(b.getUnit(e.target), 'PURIFICADO', '#bff7ff', 14, -40);
        break;
      case 'attackBarChanged': {
        const t = b.getUnit(e.target);
        this.float(t, `${e.amount > 0 ? '+' : ''}${Math.round(e.amount)}% barra`, e.amount > 0 ? '#8affc6' : '#ff9a7a', 12, -54);
        break;
      }
      case 'death': {
        const t = b.getUnit(e.target);
        this.views.get(t.uid)!.displayHp = 0;
        this.addLog(`${t.def.name} foi derrotado!`, '#ff8a8a');
        break;
      }
      case 'battleEnd':
        this.addLog(e.winner === 'player' ? 'Vitória!' : 'Derrota...', e.winner === 'player' ? '#7dffb2' : '#ff8a8a');
        break;
      case 'effectExpired':
        break;
    }
  }

  private float(u: Unit, str: string, color: string, size: number, dy = 0): void {
    const p = this.posOf(u);
    this.floating.push({ x: p.x + (Math.random() - 0.5) * 20, y: p.y - 40 + dy, text: str, color, size, life: 1.1 });
  }

  private addLog(str: string, color: string): void {
    this.log.push({ text: str, color });
    if (this.log.length > 6) this.log.shift();
  }

  private posOf(u: Unit): { x: number; y: number } {
    return (u.side === 'player' ? PLAYER_POS : ENEMY_POS)[u.slot];
  }

  // ------------------------------------------------------------------- input

  pointerMove(x: number, y: number): void {
    this.hoverSkill = this.skillButtons.find((b) => inRect(x, y, b.rect))?.id ?? null;
    this.hoverUnit = this.unitAt(x, y)?.uid ?? null;
  }

  click(x: number, y: number): void {
    if (inRect(x, y, this.autoButton)) {
      this.auto = !this.auto;
      return;
    }
    if (inRect(x, y, this.speedButton)) {
      this.speed = this.speed === 1 ? 2 : this.speed === 2 ? 3 : 1;
      return;
    }
    if (this.phase === 'ended') {
      this.start();
      return;
    }
    if (this.phase !== 'input') return;

    const btn = this.skillButtons.find((b) => inRect(x, y, b.rect));
    if (btn) {
      this.selectSkill(btn.id);
      return;
    }
    const unit = this.unitAt(x, y);
    if (unit && this.highlightedTargets().includes(unit)) {
      const skill = this.battle.getSkill(this.selectedSkill!);
      this.playerAct(skill.targeting === 'none' ? undefined : unit.uid);
    }
  }

  key(key: string): void {
    if (key === 'a' || key === 'A') this.auto = !this.auto;
    if (this.phase === 'ended' && (key === 'Enter' || key === ' ')) this.start();
    if (this.phase !== 'input') return;
    const idx = ['1', '2', '3', '4'].indexOf(key);
    const unit = this.battle.activeUnit;
    if (idx >= 0 && unit && unit.def.skills[idx]) this.selectSkill(unit.def.skills[idx]);
  }

  private selectSkill(id: string): void {
    const unit = this.battle.activeUnit;
    if (!unit || !this.battle.canUse(unit, id)) return;
    this.selectedSkill = id;
  }

  private unitAt(x: number, y: number): Unit | undefined {
    return this.battle.units.find((u) => {
      if (!u.alive) return false;
      const p = this.posOf(u);
      return Math.hypot(p.x - x, p.y - y) < HIT_RADIUS;
    });
  }

  /** Monstros que podem ser clicados para confirmar a habilidade selecionada. */
  private highlightedTargets(): Unit[] {
    const unit = this.battle.activeUnit;
    if (this.phase !== 'input' || !unit || !this.selectedSkill) return [];
    const skill = this.battle.getSkill(this.selectedSkill);
    if (skill.targeting !== 'none') return this.battle.validTargets(unit, skill);
    const hitsEnemies = skill.actions.some((a) => a.target === 'allEnemies');
    return hitsEnemies ? this.battle.enemiesOf(unit) : this.battle.alliesOf(unit);
  }

  // ------------------------------------------------------------------ render

  render(ctx: CanvasRenderingContext2D): void {
    this.bg.draw(ctx, this.time);
    this.drawTurnOrder(ctx);
    this.drawToggles(ctx);

    const highlighted = new Set(this.highlightedTargets().map((u) => u.uid));
    const sorted = [...this.battle.units].sort((a, b) => this.posOf(a).y - this.posOf(b).y);
    for (const u of sorted) this.drawUnit(ctx, u, highlighted.has(u.uid));

    for (const f of this.floating) {
      ctx.globalAlpha = Math.min(1, f.life * 2);
      text(ctx, f.text, f.x, f.y, { size: f.size, color: f.color, align: 'center', weight: '800' });
    }
    ctx.globalAlpha = 1;

    this.drawBottomPanel(ctx);
    if (this.phase === 'ended') this.drawEndOverlay(ctx);
  }

  private drawUnit(ctx: CanvasRenderingContext2D, u: Unit, highlighted: boolean): void {
    const v = this.views.get(u.uid)!;
    const base = this.posOf(u);
    let x = base.x;
    let y = base.y;
    if (v.lunge > 0 && v.lungeTo) {
      const k = Math.sin(v.lunge * Math.PI) * 0.28;
      x += (v.lungeTo.x - base.x) * k;
      y += (v.lungeTo.y - base.y) * k;
    }
    x += Math.sin(this.time * 60) * v.shake * 6;

    const active = this.battle.activeUnit === u;
    ctx.save();
    ctx.globalAlpha = v.fade;

    // sombra
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(base.x, base.y + 46, 46, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    if (active || highlighted) {
      ctx.strokeStyle = active ? '#ffe680' : this.hoverUnit === u.uid ? '#ffffff' : 'rgba(255,120,120,0.9)';
      if (highlighted && u.side === 'player' && !active) ctx.strokeStyle = this.hoverUnit === u.uid ? '#ffffff' : 'rgba(120,255,170,0.9)';
      ctx.lineWidth = 3;
      ctx.setLineDash(active ? [] : [8, 6]);
      ctx.lineDashOffset = -this.time * 30;
      ctx.beginPath();
      ctx.ellipse(base.x, base.y + 46, 54, 11, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (!u.alive) ctx.filter = 'grayscale(1) brightness(0.6)';
    drawMonster(ctx, u.def.look, x, y, MONSTER_SIZE, u.alive ? this.time : 0, u.side === 'player' ? 1 : -1);
    ctx.filter = 'none';
    {
      if (v.flash > 0) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = `rgba(255,255,255,${v.flash * 0.35})`;
        ctx.beginPath();
        ctx.arc(x, y, 45, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
      }
    }

    // nome, elemento e barras
    const el = ELEMENT_INFO[u.def.element];
    const bx = base.x - 50;
    const by = base.y + 68;
    ctx.fillStyle = el.color;
    ctx.beginPath();
    ctx.arc(bx + 5, by, 5, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, u.def.name, bx + 14, by, { size: 13 });
    const hpRatio = v.displayHp / u.maxHp;
    bar(ctx, { x: bx, y: by + 9, w: 100, h: 8 }, hpRatio, hpRatio > 0.5 ? '#46d97a' : hpRatio > 0.25 ? '#e6c43a' : '#e0503a');
    bar(ctx, { x: bx, y: by + 20, w: 100, h: 4 }, u.attackBar / 100, '#6ad8ff');

    // efeitos ativos
    let ex = bx;
    for (const eff of u.effects) {
      const info = EFFECT_INFO[eff.type];
      ctx.font = '700 9px system-ui, sans-serif';
      const label = `${info.short}${eff.turns}`;
      const w = ctx.measureText(label).width + 6;
      roundRect(ctx, { x: ex, y: by + 28, w, h: 13 }, 3);
      ctx.fillStyle = info.color;
      ctx.fill();
      text(ctx, label, ex + 3, by + 35, { size: 9, color: '#08131f', weight: '800', shadow: false });
      ex += w + 3;
    }
    ctx.restore();
  }

  private drawTurnOrder(ctx: CanvasRenderingContext2D): void {
    const order = this.battle.winner ? [] : this.battle.predictTurnOrder(8);
    panel(ctx, { x: 14, y: 10, w: 560, h: 76 });
    text(ctx, 'PRÓXIMOS TURNOS', 26, 22, { size: 10, color: '#8fb8d8' });
    order.forEach((u, i) => {
      const x = 52 + i * 64;
      const y = 56;
      ctx.fillStyle = u.side === 'player' ? 'rgba(60,140,255,0.35)' : 'rgba(255,90,80,0.35)';
      ctx.beginPath();
      ctx.arc(x, y, i === 0 ? 24 : 20, 0, Math.PI * 2);
      ctx.fill();
      if (i === 0) {
        ctx.strokeStyle = '#ffe680';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      drawMonster(ctx, u.def.look, x, y, i === 0 ? 34 : 28, this.time, u.side === 'player' ? 1 : -1);
    });
  }

  private drawToggles(ctx: CanvasRenderingContext2D): void {
    panel(ctx, this.autoButton, this.auto ? 'rgba(40,150,90,0.85)' : undefined);
    text(ctx, this.auto ? 'AUTO: ON' : 'AUTO: OFF', this.autoButton.x + 50, this.autoButton.y + 17, { size: 13, align: 'center' });
    panel(ctx, this.speedButton);
    text(ctx, `VELOC. x${this.speed}`, this.speedButton.x + 50, this.speedButton.y + 17, { size: 13, align: 'center' });
  }

  private drawBottomPanel(ctx: CanvasRenderingContext2D): void {
    const area: Rect = { x: 14, y: 566, w: WIDTH - 28, h: 140 };
    panel(ctx, area);
    this.skillButtons = [];

    // registro de batalha
    const logX = 900;
    text(ctx, 'REGISTRO', logX, area.y + 16, { size: 10, color: '#8fb8d8' });
    this.log.forEach((l, i) => text(ctx, l.text, logX, area.y + 36 + i * 17, { size: 12, color: l.color, weight: '500' }));

    const unit = this.battle.activeUnit;
    if (!unit || unit.side !== 'player' || this.phase !== 'input') {
      const msg = this.phase === 'ended' ? '' : this.auto ? 'Modo automático ativo.' : 'Aguardando...';
      text(ctx, msg, 40, area.y + 70, { size: 16, color: '#8fb8d8' });
      return;
    }

    // retrato do monstro ativo
    const el = ELEMENT_INFO[unit.def.element];
    drawMonster(ctx, unit.def.look, 80, area.y + 62, 70, this.time, 1);
    text(ctx, unit.def.name, 80, area.y + 112, { size: 14, align: 'center' });
    text(ctx, `${el.name} · ${unit.def.species}`, 80, area.y + 128, { size: 10, color: el.color, align: 'center', weight: '500' });

    unit.def.skills.forEach((id, i) => {
      const skill = this.battle.getSkill(id);
      const r: Rect = { x: 160 + i * 182, y: area.y + 14, w: 172, h: 60 };
      this.skillButtons.push({ id, rect: r });
      const cd = this.battle.cooldownOf(unit, id);
      const selected = this.selectedSkill === id;
      const fill = cd > 0 ? 'rgba(30,40,55,0.9)' : selected ? 'rgba(40,120,190,0.95)' : this.hoverSkill === id ? 'rgba(30,80,130,0.95)' : 'rgba(15,50,90,0.9)';
      panel(ctx, r, fill, selected ? '#ffe680' : undefined);
      text(ctx, `${i + 1}`, r.x + 12, r.y + 14, { size: 11, color: '#8fb8d8' });
      text(ctx, skill.name, r.x + 26, r.y + 15, { size: 14, color: cd > 0 ? '#7a8a9a' : '#ffffff' });
      const sub = cd > 0 ? `Recarga: ${cd} turno${cd > 1 ? 's' : ''}` : skill.cooldown > 0 ? `Recarga ${skill.cooldown}` : 'Sem recarga';
      text(ctx, sub, r.x + 12, r.y + 40, { size: 11, color: cd > 0 ? '#ff9a7a' : '#8fb8d8', weight: '500' });
    });

    const shown = this.battle.getSkill(this.hoverSkill ?? this.selectedSkill ?? unit.def.skills[0]);
    const lines = wrap(ctx, shown.description, 540, 13);
    lines.slice(0, 2).forEach((l, i) => text(ctx, l, 160, area.y + 92 + i * 17, { size: 13, color: '#d6ecff', weight: '500' }));
    const hint =
      this.selectedSkill && this.battle.getSkill(this.selectedSkill).targeting === 'none'
        ? 'Clique em qualquer alvo destacado para usar.'
        : 'Escolha uma habilidade (1-3) e clique no alvo.';
    text(ctx, hint, 160, area.y + 128, { size: 11, color: '#8fb8d8', weight: '500' });
  }

  private drawEndOverlay(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = 'rgba(0,8,20,0.6)';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    const win = this.battle.winner === 'player';
    text(ctx, win ? 'VITÓRIA!' : 'DERROTA', WIDTH / 2, HEIGHT / 2 - 30, {
      size: 64,
      align: 'center',
      weight: '800',
      color: win ? '#7dffb2' : '#ff8a8a',
    });
    text(ctx, `Turnos: ${this.battle.turn}`, WIDTH / 2, HEIGHT / 2 + 20, { size: 16, align: 'center', color: '#bfe8ff' });
    text(ctx, 'Clique para lutar de novo', WIDTH / 2, HEIGHT / 2 + 56, { size: 18, align: 'center' });
  }
}

function eventDuration(e: BattleEvent): number {
  switch (e.type) {
    case 'skillUsed':
      return 0.45;
    case 'damage':
      return 0.22;
    case 'death':
      return 0.5;
    case 'turnSkipped':
      return 0.6;
    case 'heal':
    case 'effectApplied':
    case 'effectResisted':
    case 'attackBarChanged':
    case 'cleansed':
      return 0.15;
    case 'battleEnd':
      return 0.8;
    default:
      return 0.05;
  }
}
