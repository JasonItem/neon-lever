/* ============ 桌面宠物「臭臭」:QQ宠物式常驻桌宠 ============
   精灵图集: l-yanjunnn/chouchou-codex-pet (CC BY 4.0) 8列×11行, 格192×208
   行: 0静息 1待机 2奔跑 3挥手 4跳跃 5审阅 6失败 7跑左 8跑右 | 9-10朝向帧
============================================================ */
import spriteUrl from './assets/pet/spritesheet.webp';
import { $, clamp, vr } from './config';

export const petImg = new Image();
petImg.src = spriteUrl;

const CELL_W = 96, CELL_H = 104;   // 显示尺寸(原格 192×208 的一半)

interface PState { row: number; cols: number; fps: number; loop: boolean; }
// 帧数按图集实际绘制数(空帧会跳过,避免“消失一帧”)
const STATES: Record<string, PState> = {
  idle: { row: 0, cols: 7, fps: 5, loop: true },
  wait: { row: 1, cols: 8, fps: 5, loop: true },
  walk: { row: 2, cols: 8, fps: 11, loop: true },
  wave: { row: 3, cols: 4, fps: 8, loop: false },
  jump: { row: 4, cols: 5, fps: 10, loop: false },
  review: { row: 5, cols: 8, fps: 5, loop: true },
  sad: { row: 6, cols: 6, fps: 4, loop: true },
  dragL: { row: 7, cols: 6, fps: 10, loop: true },
  dragR: { row: 8, cols: 6, fps: 10, loop: true },
};

const PET = {
  el: null as HTMLElement | null,
  sprite: null as HTMLElement | null,
  bubble: null as HTMLElement | null,
  state: 'idle' as string,
  col: 0, ft: 0,
  x: 200, y: 500,
  targetX: 0, targetY: 0, walking: false,
  faceRight: false,
  bobT: 0,
  sayT: 0,
  moodT: 0,
  dragging: false,
  dragMoved: false,
  petCD: 0,
};

const QUIPS = [
  '喵~', '摸摸我?', '今天也要赚钱呀', '别爆仓哦', '我盯着你呢', '……呼噜呼噜',
  'K 线是什么,能吃吗', '累了就歇一会儿', '我帮你踩键盘?', '加油,铲屎的',
];
const PET_LINES: Record<string, string[]> = {
  liq: ['呜……别难过', '摸摸你……', '钱没了,还有我'],
  win: ['喵!!', '好厉害!', '今晚加鸡腿!'],
  awk: ['!!', '你发光了!', '冲啊!'],
  brk: ['……', '睡一会儿吧', '我陪你'],
  cat: ['喵哈哈~', '键盘真好玩', '我是不是按了什么'],
  day: ['新的一天!', '今天也要加油', '早安~'],
  night: ['zzZ……', '晚安……'],
};

function setState(s: string) {
  PET.state = s;
  PET.col = 0;
  PET.ft = 0;
  // 立即刷新帧,避免沿用旧动作的一帧
  const st = STATES[s] || STATES.idle;
  if (PET.sprite) (PET.sprite as HTMLElement).style.backgroundPosition = `0px ${-st.row * CELL_H}px`;
}
function petSay(text: string, dur = 2.6) {
  const b = PET.bubble; if (!b) return;
  b.textContent = text;
  b.classList.remove('hidden');
  PET.sayT = dur;
}
function spawnHearts(n = 5) {
  const el = PET.el; if (!el) return;
  for (let i = 0; i < n; i++) {
    const h = document.createElement('div');
    h.className = 'pet-heart';
    h.style.left = (20 + vr() * 56) + 'px';
    h.style.top = (10 + vr() * 30) + 'px';
    el.appendChild(h);
    setTimeout(() => h.remove(), 1200);
  }
}

/* ---------- 对外事件 ---------- */
export function petEvent(kind: keyof typeof PET_LINES | 'pet' | 'sleep') {
  if (!PET.el) return;
  if (kind === 'pet') {
    setState('wave');
    spawnHearts(4);
    petSay(QUIPS[Math.floor(vr() * QUIPS.length)]);
    return;
  }
  if (kind === 'sleep') { setState('wait'); petSay(PET_LINES.night[0], 4); return; }
  const lines = PET_LINES[kind];
  if (lines) {
    petSay(lines[Math.floor(vr() * lines.length)]);
    if (kind === 'win' || kind === 'awk') setState('jump');
    else if (kind === 'liq' || kind === 'brk') setState('sad');
    else if (kind === 'cat') { startWalk(true); petSay(PET_LINES.cat[0]); }
    else setState('wave');
    PET.moodT = 5;
  }
}
export function petGreeting() {
  petSay('你好呀,我是臭臭~', 3.5);
  setState('wave');
}

/* ---------- 随机游走 ---------- */
function startWalk(sprint = false) {
  const desk = document.getElementById('app');
  if (!desk) return;
  const W = desk.clientWidth, H = desk.clientHeight;
  PET.targetX = 40 + vr() * Math.max(60, W - 140);
  PET.targetY = H * (0.55 + vr() * 0.32);
  PET.walking = true;
  PET.faceRight = PET.targetX > PET.x;
  setState('walk');
  if (sprint) { PET.targetX = PET.faceRight ? W - 130 : 30; }
}

/* ---------- 初始化 ---------- */
export function initPet() {
  if (PET.el) return;
  const app = $('#app');
  if (!app) return;
  const el = document.createElement('div');
  el.id = 'pet';
  el.innerHTML = '<div class="pet-bubble hidden"></div><div class="pet-sprite"></div>';
  app.appendChild(el);
  PET.el = el;
  PET.sprite = el.querySelector('.pet-sprite');
  PET.bubble = el.querySelector('.pet-bubble');
  const sp = PET.sprite as HTMLElement;
  sp.style.width = CELL_W + 'px';
  sp.style.height = CELL_H + 'px';
  sp.style.backgroundImage = `url(${spriteUrl})`;
  sp.style.backgroundSize = `${CELL_W * 8}px ${CELL_H * 11}px`;

  // 初始位置:桌面右下
  PET.x = Math.max(40, app.clientWidth - 320);
  PET.y = app.clientHeight - 250;
  render();

  /* 交互:点击摸它 / 双击跳 / 拖拽移动 */
  let downX = 0, downY = 0, ox = 0, oy = 0;
  el.addEventListener('pointerdown', (e: PointerEvent) => {
    PET.dragging = true; PET.dragMoved = false;
    downX = e.clientX; downY = e.clientY; ox = PET.x; oy = PET.y;
    el.setPointerCapture(e.pointerId);
  });
  el.addEventListener('pointermove', (e: PointerEvent) => {
    if (!PET.dragging) return;
    const dx = e.clientX - downX, dy = e.clientY - downY;
    if (Math.abs(dx) + Math.abs(dy) > 6) PET.dragMoved = true;
    if (PET.dragMoved) {
      const app2 = $('#app');
      PET.x = clamp(ox + dx, -20, (app2?.clientWidth || 1200) - 60);
      PET.y = clamp(oy + dy, 30, (app2?.clientHeight || 800) - 90);
      // 拖拽方向动画(图集第 7/8 行)
      if (Math.abs(dx) > 4) {
        PET.faceRight = dx > 0;
        const ds = dx > 0 ? 'dragR' : 'dragL';
        if (PET.state !== ds) setState(ds);
      }
      render();
    }
  });
  const up = (e: PointerEvent) => {
    if (!PET.dragging) return;
    PET.dragging = false;
    try { el.releasePointerCapture(e.pointerId); } catch (err) { }
    if (!PET.dragMoved) {
      // 摸摸它
      PET.walking = false;
      window.dispatchEvent(new CustomEvent('pet-interact'));
      petEvent('pet');
    } else {
      setState('idle');
    }
  };
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener('dblclick', () => {
    setState('jump');
    window.dispatchEvent(new CustomEvent('pet-interact'));
    petSay('喵!', 1.5);
  });

  // 行为心跳
  setInterval(() => {
    if (!PET.el) return;
    if (PET.petCD > 0) PET.petCD -= 2;
    if (PET.sayT > 0) {
      PET.sayT -= 2;
      if (PET.sayT <= 0 && PET.bubble) PET.bubble.classList.add('hidden');
    }
    if (PET.moodT > 0) { PET.moodT -= 2; return; }
    if (!PET.walking && !PET.dragging && PET.state !== 'wave' && PET.state !== 'jump') {
      if (vr() < 0.28) startWalk();
      else if (vr() < 0.12) setState(vr() < 0.5 ? 'idle' : 'wait');
      else if (vr() < 0.06) petSay(QUIPS[Math.floor(vr() * QUIPS.length)]);
    }
  }, 2000);
}

/* ---------- 渲染循环(由 game.ts 每帧调用) ---------- */
function render() {
  if (!PET.el || !PET.sprite) return;
  PET.el.style.transform = `translate(${PET.x}px,${PET.y}px)`;
  // 图集奔跑/待机帧朝左,向右移动时水平翻转
  const sp = PET.sprite;
  sp.style.transform = PET.faceRight ? 'scaleX(-1)' : '';
}
export function petTick(dt: number) {
  if (!PET.el) return;
  const st = STATES[PET.state] || STATES.idle;
  PET.ft += dt;
  const frameDur = 1 / st.fps;
  if (PET.ft >= frameDur) {
    PET.ft -= frameDur;
    let col = PET.col + 1;
    if (col >= st.cols) col = st.loop ? 0 : st.cols - 1;
    if (!st.loop && PET.col >= st.cols - 1 && PET.moodT <= 0) {
      // 一次性动画结束 → 回静息
      if (PET.state === 'wave' || PET.state === 'jump') setState('idle');
    }
    PET.col = col;
    (PET.sprite as HTMLElement).style.backgroundPosition = `${-PET.col * CELL_W}px ${-st.row * CELL_H}px`;
  }
  // 行走位移
  if (PET.walking && !PET.dragging) {
    const speed = 130 * dt;
    const dx = PET.targetX - PET.x, dy = PET.targetY - PET.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 8) {
      PET.walking = false;
      setState('idle');
    } else {
      PET.x += dx / dist * Math.min(speed, dist);
      PET.y += dy / dist * Math.min(speed, dist);
      PET.faceRight = dx > 0;
      if (PET.state !== 'walk' && PET.moodT <= 0) setState('walk');
    }
    render();
  }
  // 呼吸浮动
  PET.bobT += dt;
  if (PET.sprite && !PET.walking) {
    (PET.sprite as HTMLElement).style.marginTop = (Math.sin(PET.bobT * 2) * 1.6) + 'px';
  }
}
