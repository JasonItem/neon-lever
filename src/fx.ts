/* ============ 特效层:粒子 / 震屏 / 大字 / 走马灯 / glitch ============ */
import { $, clamp, vr, hash } from './config';
import { PAL } from './art';
import { petImg } from './pet';

export interface FloatItem { text: string; color: string; x: number; y: number; t: number; d: number; }
export interface Part { k: string; x: number; y: number; vx: number; vy: number; r: number; vr: number; t: number; g: number | null; [key: string]: any; }
export interface Ring { x: number; y: number; t: number; d: number; R: number; color: string; text?: string; }
export interface Stamp { x: number; y: number; t: number; d: number; text: string; crack?: boolean; }
export interface Crack { x: number; y: number; rays: number[][][]; t: number; }

export const FX = {
  speed: null as any, cracks: [] as Crack[], parts: [] as Part[], floats: [] as FloatItem[],
  shake: 0, cut: null as any, cat: null as any, blots: [] as any[], stamps: [] as Stamp[],
  rings: [] as Ring[], lid: null as any, flash: null as any, glitch: 0, n: 0,
};
for (let i = 0; i < 18; i++) {
  FX.blots.push({ side: i % 4, k: hash(i * 9.7), r: 50 + hash(i * 3.1) * 110, w: hash(i * 5.3) });
}
export const RM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function fxClear() {
  FX.speed = null; FX.cracks.length = 0; FX.parts.length = 0; FX.floats.length = 0;
  FX.cut = null; FX.cat = null; FX.stamps.length = 0; FX.rings.length = 0; FX.lid = null; FX.flash = null; FX.glitch = 0; FX.shake = 0;
}
export function shake(a: number) { if (!RM) FX.shake = Math.max(FX.shake, a); }
export function fxSpeed(d: number) { if (RM) return; FX.speed = { t: d, d, seed: vr() * 100 }; }
export function fxGlitch(d: number) { FX.glitch = Math.max(FX.glitch, d); }

/* ---------- DOM 大字 / 横幅 / toast ---------- */
export function splash(main: string, sub: string, kind: string) {
  const box = $('#splash'); if (!box) return;
  const el = document.createElement('div');
  el.className = 'sp ' + String(kind).split(' ').map(k => 'sp-' + k).join(' ');
  el.innerHTML = '<div class="sp-sub"></div><div class="sp-main"></div>';
  (el.children[0] as HTMLElement).textContent = sub;
  (el.children[1] as HTMLElement).textContent = main;
  box.appendChild(el);
  setTimeout(() => el.remove(), 1700);
  while (box.children.length > 4) box.firstChild!.remove();
}
export function tape(text: string) {
  const box = $('#splash'); if (!box) return;
  for (const k of [0, 1]) {
    const el = document.createElement('div');
    el.className = 'tape tape-' + k;
    el.innerHTML = '<span></span>';
    (el.firstChild as HTMLElement).textContent = (text + ' · ').repeat(5);
    box.appendChild(el);
    setTimeout(() => el.remove(), 2100);
  }
}
export function toast(msg: string, label?: string) {
  const t = $('#toast'); if (!t) return;
  const el = document.createElement('div');
  el.className = label ? 'tst nar' : 'tst';
  if (label) {
    el.innerHTML = '<b></b> <span></span>';
    (el.children[0] as HTMLElement).textContent = label;
    (el.children[1] as HTMLElement).textContent = msg;
  } else el.textContent = msg;
  t.appendChild(el);
  setTimeout(() => el.classList.add('out'), 1700);
  setTimeout(() => el.remove(), 2200);
  while (t.children.length > 3) t.firstChild!.remove();
}
export function fxTap(x: number, y: number, big = false) {
  const box = $('#taps'); if (!box) return;
  const a = ($('#app') as HTMLElement).getBoundingClientRect();
  const el = document.createElement('i');
  el.className = 'tap' + (big ? ' big' : '');
  el.style.left = (x - a.left) + 'px'; el.style.top = (y - a.top) + 'px';
  box.appendChild(el); setTimeout(() => el.remove(), 520);
  while (box.children.length > 8) box.firstChild!.remove();
}
export function subsShow(text: string, dur = 2.8) {
  const el = $('#subs'); if (!el) return;
  el.textContent = text; el.classList.remove('hidden');
  clearTimeout((el as any)._t);
  (el as any)._t = setTimeout(() => el.classList.add('hidden'), dur * 1000);
}

/* ---------- 元素位置 ---------- */
export function appRect(el: any) {
  const a = ($('#app') as HTMLElement).getBoundingClientRect();
  const r = (typeof el === 'string' ? $(el) : el).getBoundingClientRect();
  return { x: r.left - a.left, y: r.top - a.top, w: r.width, h: r.height };
}
const elRect = (el: any) => {
  const e = typeof el === 'string' ? $(el) : el;
  return e && e.getClientRects().length ? appRect(e) : null;
};

/* ---------- 粒子动作 ---------- */
export function fxArrows(el: any, dir: number) {
  const r = elRect(el); if (!r) return;
  FX.n++;
  if (RM) { FX.rings.push({ x: r.x + r.w / 2, y: r.y + r.h / 2, t: 0, d: .35, R: 40, color: dir > 0 ? '#FF3B4E' : '#00E07A' }); return; }
  for (let i = 0; i < 14; i++) FX.parts.push({
    k: 'arrow', dir, x: r.x + r.w * (.15 + vr() * .7), y: r.y + r.h * .5,
    vx: (vr() - .5) * 120, vy: -dir * (240 + vr() * 260), r: 0, vr: 0, t: .75 + vr() * .35, g: dir * 220, s: .7 + vr() * .7,
  });
}
export function fxFly(from: any, to: any, n: number, kind = 'coin') {
  const a = elRect(from), b = elRect(to); if (!a || !b) return;
  FX.n++;
  if (RM) { FX.rings.push({ x: b.x + b.w / 2, y: b.y + b.h / 2, t: 0, d: .4, R: 30, color: '#FFD21A' }); return; }
  for (let i = 0; i < n; i++) FX.parts.push({
    k: 'fly', kind, x0: a.x + a.w * (.2 + vr() * .6), y0: a.y + a.h * (.2 + vr() * .6),
    x1: b.x + b.w * (.3 + vr() * .4), y1: b.y + b.h / 2, bend: (vr() - .5) * 220 - 80,
    u: -i * .045, sp: 1.5 + vr() * .5, x: -99, y: -99, vx: 0, vy: 0, r: 0, vr: 0, t: 3, g: 0,
  });
}
export function fxShatter(el: any) {
  const r = elRect(el); if (!r) return;
  FX.n++;
  const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
  if (RM) { FX.rings.push({ x: cx, y: cy, t: 0, d: .35, R: 36, color: '#E8F6FF' }); return; }
  for (let i = 0; i < 16; i++) {
    const a = vr() * 6.3, s = 120 + vr() * 260;
    FX.parts.push({
      k: 'shard', x: cx + (vr() - .5) * r.w * .6, y: cy + (vr() - .5) * r.h * .5,
      vx: Math.cos(a) * s, vy: Math.sin(a) * s - 120, r: vr() * 6, vr: (vr() - .5) * 14, t: .9 + vr() * .4, g: 300, sz: 5 + vr() * 9,
    });
  }
  FX.stamps.push({ x: cx, y: cy, t: 0, d: .55, text: '咔', crack: true });
}
export function fxStamp(el: any, text: string) {
  const r = elRect(el); if (!r) return;
  FX.n++; FX.stamps.push({ x: r.x + r.w / 2, y: r.y + r.h / 2, t: 0, d: RM ? .35 : .7, text });
}
export function fxBreath() {
  const r = elRect('#player-widget'); if (!r) return;
  FX.n++;
  const x = r.x + r.w * .5, y = r.y + r.h * .55;
  for (let i = 0; i < (RM ? 1 : 3); i++) FX.rings.push({ x, y, t: -i * .28, d: 1.3, R: Math.min(r.w, r.h) * .55, color: '#7FC8F8', text: i === 0 ? '呼——' : '' });
}
export function fxEyelid() {
  const r = elRect('#cv-chart'); if (!r) return;
  FX.n++; FX.lid = { r, t: 0, d: RM ? .2 : .45 };
}
export function fxAwaken() {
  FX.n++;
  FX.flash = { t: 0, d: RM ? .25 : .6, color: '84,255,159' };
  fxGlitch(.8);
  const r = elRect('#btn-awk');
  if (r && !RM) for (let i = 0; i < 3; i++) FX.rings.push({ x: r.x + r.w / 2, y: r.y + r.h / 2, t: -i * .12, d: .8, R: 220, color: '#54FF9F' });
}
export function fxFloat(text: string, color: string, sel: any) {
  const el = typeof sel === 'string' ? $(sel) : sel;
  if (!el || !el.getClientRects().length) return;
  const r = appRect(el);
  FX.floats.push({ text, color, x: r.x + r.w / 2, y: r.y + Math.min(r.h * .4, 60), t: 0, d: 1.7 });
}
export function fxHearts(rect: { x: number; y: number; w: number; h: number }, n: number) {
  for (let i = 0; i < n; i++) FX.parts.push({
    k: 'heart', x: rect.x + vr() * rect.w, y: rect.y + vr() * rect.h * .4,
    vx: (vr() - .5) * 40, vy: -60 - vr() * 60, r: (vr() - .5) * .6, vr: (vr() - .5) * 2, t: 1.4 + vr() * .6, g: -40,
  });
}
export function fxCoins(n: number, rect?: { x: number; y: number; w: number; h: number }) {
  const W = ($('#app') as HTMLElement).clientWidth;
  const R = rect || { x: 0, y: -20, w: W, h: 1e5 };
  for (let i = 0; i < n; i++) FX.parts.push({
    k: 'coin', x: R.x + vr() * R.w, y: R.y - 20 - vr() * (rect ? 60 : 200),
    vx: (vr() - .5) * 60, vy: 80 + vr() * 160, r: vr() * 6, vr: (vr() - .5) * 8, t: 3, g: 160, yMax: R.y + R.h,
  });
}
export function fxCrack(targetSel = '#app-window') {
  const r = appRect($(targetSel));
  const x = r.x + r.w * (.55 + vr() * .2), y = r.y + r.h * (.35 + vr() * .3);
  const rays: number[][][] = [];
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2 + vr() * .4, pts = [[x, y]];
    let px = x, py = y;
    const L = 60 + vr() * 260;
    for (let s = 1; s <= 6; s++) {
      px = x + Math.cos(a + (vr() - .5) * .3) * L * s / 6;
      py = y + Math.sin(a + (vr() - .5) * .3) * L * s / 6;
      pts.push([px, py]);
    }
    rays.push(pts);
  }
  FX.cracks.push({ x, y, rays, t: 1.6 });
}
export function fxSpeedLinesNow(d: number) { fxSpeed(d); }
export function fxCutAhoge() { FX.cut = { t: 0, leaf: 0 }; }
export function fxCatWalk() { FX.cat = { t: 0, d: 2.4 }; }

/* ---------- 绘制 ---------- */
// 软件窗口之外的区域(玩家情绪层):裂纹/glitch/速度线只在窗口外显现
function clipOutsideWindow(c: CanvasRenderingContext2D, W: number, H: number): boolean {
  const win = document.getElementById('app-window');
  if (!win || !win.getClientRects().length) return true;
  const a = ($('#app') as HTMLElement).getBoundingClientRect();
  const r = win.getBoundingClientRect();
  const x = r.left - a.left, y = r.top - a.top;
  if (x <= 0 && y <= 0 && x + r.width >= W && y + r.height >= H) return false;
  c.beginPath();
  c.rect(0, 0, W, H);
  c.rect(x, y, r.width, r.height);
  c.clip('evenodd');
  return true;
}
export function drawFX(dt: number, cv: HTMLCanvasElement, state: {
  san: number; danger: number; eyes: boolean; brk: number; brkD: number; brkFlash: number; inGame: boolean; chartSel: string; girlSel: string;
}) {
  const c = cv.getContext('2d')!;
  const W = cv.clientWidth, H = cv.clientHeight;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, W, H);

  /* 理智侵蚀:边缘数字噪点渐晕 */
  if (state.inGame) {
    const a = clamp((46 - state.san) / 46, 0, 1) * (state.eyes ? .5 : 1);
    if (a > .01) {
      const beat = state.danger > .4 ? (Math.sin(performance.now() / 1000 * 7) * .5 + .5) * .12 : 0;
      const gr = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * (.44 - a * .14), W / 2, H / 2, Math.hypot(W, H) * .62);
      gr.addColorStop(0, 'rgba(2,4,10,0)'); gr.addColorStop(1, `rgba(2,4,10,${Math.min(.93, a * .88 + beat)})`);
      c.fillStyle = gr; c.fillRect(0, 0, W, H);
      const ba = clamp((a - .35) / .65, 0, 1);
      if (ba > 0) {
        c.fillStyle = 'rgba(2,4,10,.94)';
        for (const b of FX.blots) {
          const p = b.k, wob = Math.sin(performance.now() / 1000 * 1.3 + b.w * 6) * 5 * ba;
          const r = b.r * ba * (b.side === 0 ? .32 : 1) + wob;
          if (r < 2) continue;
          let x: number, y: number;
          if (b.side === 0) { x = p * W; y = 0; } else if (b.side === 1) { x = W; y = (.3 + p * .7) * H; }
          else if (b.side === 2) { x = p * W; y = H; } else { x = 0; y = (.3 + p * .7) * H; }
          c.beginPath(); c.arc(x, y, r, 0, 6.3); c.fill();
        }
        // 数据流噪声线
        if (state.san < 14 && vr() < .25) {
          c.fillStyle = vr() < .5 ? 'rgba(0,229,255,.28)' : 'rgba(255,46,136,.32)';
          c.fillRect(0, vr() * H, W, 2 + vr() * 6);
        }
      }
    }
    /* 心跳红边 */
    if (state.danger > .5) {
      const k = (state.danger - .5) * 2, p = (Math.sin(performance.now() / 1000 * 8) * .5 + .5);
      const gr2 = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .3, W / 2, H / 2, Math.hypot(W, H) * .6);
      gr2.addColorStop(0, 'rgba(255,59,78,0)'); gr2.addColorStop(1, `rgba(255,59,78,${(.12 + .2 * p) * k})`);
      c.fillStyle = gr2; c.fillRect(0, 0, W, H);
    }
  }

  /* 速度线(仅窗口外的桌面空间) */
  if (FX.speed) {
    const s = FX.speed; s.t -= dt;
    if (s.t <= 0) FX.speed = null;
    else {
      c.save();
      if (clipOutsideWindow(c, W, H)) {
        c.globalAlpha = clamp(s.t / s.d, 0, 1) * .5;
        const cx = W / 2, cy = H / 2, inner = Math.min(W, H) * .36;
        c.strokeStyle = 'rgba(63,199,255,.7)'; c.lineWidth = 1.6;
        for (let i = 0; i < 80; i++) {
          const a = hash(i * 3.1 + Math.floor(performance.now() / 1000 * 12) + s.seed) * Math.PI * 2;
          const r0 = inner + hash(i * 7.7) * inner * .4;
          c.beginPath();
          c.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
          c.lineTo(cx + Math.cos(a) * (r0 + 160 + hash(i * 2.2) * 260), cy + Math.sin(a) * (r0 + 160 + hash(i * 2.2) * 260));
          c.stroke();
        }
      }
      c.restore();
    }
  }

  /* 裂纹(玩家情绪:世界在软件之外裂开) */
  for (let i = FX.cracks.length - 1; i >= 0; i--) {
    const k = FX.cracks[i]; k.t -= dt;
    if (k.t <= 0) { FX.cracks.splice(i, 1); continue; }
    c.save();
    if (clipOutsideWindow(c, W, H)) {
      c.globalAlpha = clamp(k.t, 0, 1) * .85; c.lineJoin = 'miter';
      for (const pass of [[4, 'rgba(8,10,18,.9)'], [1.6, 'rgba(200,225,255,.75)']]) {
        c.lineWidth = pass[0]; c.strokeStyle = pass[1];
        c.beginPath();
        for (const r of k.rays) {
          c.moveTo(r[0][0], r[0][1]);
          for (const p of r) c.lineTo(p[0], p[1]);
        }
        for (let ring = 1; ring <= 2; ring++) {
          for (let j = 0; j < k.rays.length; j++) {
            const a = k.rays[j][ring * 2], b = k.rays[(j + 1) % k.rays.length][ring * 2];
            if (a && b) { c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); }
          }
        }
        c.stroke();
      }
    }
    c.restore();
  }

  /* 粒子 */
  for (let i = FX.parts.length - 1; i >= 0; i--) {
    const p = FX.parts[i];
    if (p.k === 'fly') {
      p.u += dt * p.sp;
      if (p.u >= 1) { FX.parts.splice(i, 1); continue; }
      if (p.u < 0) continue;
      const u = p.u * p.u * (3 - 2 * p.u), mx = (p.x0 + p.x1) / 2, my = Math.min(p.y0, p.y1) + p.bend, q = 1 - u;
      const x = q * q * p.x0 + 2 * q * u * mx + u * u * p.x1, y = q * q * p.y0 + 2 * q * u * my + u * u * p.y1;
      c.save(); c.translate(x, y); c.rotate(u * 6);
      if (p.kind === 'bill') {
        c.fillStyle = '#54FF9F'; c.fillRect(-14, -8, 28, 16);
        c.lineWidth = 2; c.strokeStyle = '#0A0E1A'; c.strokeRect(-14, -8, 28, 16);
        c.fillStyle = '#0A0E1A'; c.font = '900 11px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('¥', 0, 1);
      } else {
        c.font = '400 24px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.lineWidth = 5; c.strokeStyle = '#0A0E1A'; c.strokeText('¥', 0, 0);
        c.fillStyle = '#FFD21A'; c.fillText('¥', 0, 0);
      }
      c.restore(); continue;
    }
    p.t -= dt;
    if (p.g != null) p.vy += p.g * dt;
    p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
    if (p.t <= 0 || p.y > H + 40 || (p.yMax && p.y > p.yMax - 10)) { FX.parts.splice(i, 1); continue; }
    c.save(); c.translate(p.x, p.y); c.rotate(p.r);
    if (p.k === 'coin') {
      c.font = '400 26px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.lineWidth = 5; c.strokeStyle = '#0A0E1A'; c.strokeText('¥', 0, 0);
      c.fillStyle = '#FFD21A'; c.fillText('¥', 0, 0);
    } else if (p.k === 'heart') {
      c.globalAlpha = clamp(p.t, 0, 1);
      c.fillStyle = '#FF4D8D';
      c.beginPath();
      const hs = 10;
      c.moveTo(0, hs * .35);
      c.bezierCurveTo(-hs, -hs * .45, -hs * .5, -hs * 1.1, 0, -hs * .35);
      c.bezierCurveTo(hs * .5, -hs * 1.1, hs, -hs * .45, 0, hs * .35);
      c.closePath(); c.fill();
      c.globalAlpha = 1;
    } else if (p.k === 'arrow') {
      c.globalAlpha = clamp(p.t * 2, 0, 1);
      c.scale(p.s, p.s);
      c.font = '400 26px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.lineWidth = 5; c.strokeStyle = '#0A0E1A';
      const ch = p.dir > 0 ? '▲' : '▼';
      c.strokeText(ch, 0, 0);
      c.fillStyle = p.dir > 0 ? '#FF3B4E' : '#00E07A'; c.fillText(ch, 0, 0);
      c.globalAlpha = 1;
    } else if (p.k === 'shard') {
      c.globalAlpha = clamp(p.t * 1.6, 0, 1);
      c.fillStyle = 'rgba(190,235,255,.95)'; c.strokeStyle = '#0A0E1A'; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(0, -p.sz); c.lineTo(p.sz * .7, p.sz * .6); c.lineTo(-p.sz * .5, p.sz * .4);
      c.closePath(); c.fill(); c.stroke(); c.globalAlpha = 1;
    }
    c.restore();
  }

  /* 光环 */
  for (let i = FX.rings.length - 1; i >= 0; i--) {
    const k = FX.rings[i]; k.t += dt;
    if (k.t >= k.d) { FX.rings.splice(i, 1); continue; }
    if (k.t < 0) continue;
    const p = k.t / k.d;
    c.globalAlpha = (1 - p) * .8;
    c.strokeStyle = k.color; c.lineWidth = 6 * (1 - p) + 1;
    c.beginPath(); c.arc(k.x, k.y, 8 + k.R * (1 - Math.pow(1 - p, 2)), 0, 6.3); c.stroke();
    if (k.text) {
      c.font = '400 24px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = '#E8F6FF'; c.fillText(k.text, k.x, k.y - k.R * .5 * p - 20);
    }
    c.globalAlpha = 1;
  }

  /* 印章 */
  for (let i = FX.stamps.length - 1; i >= 0; i--) {
    const k = FX.stamps[i]; k.t += dt;
    if (k.t >= k.d) { FX.stamps.splice(i, 1); continue; }
    const p = k.t / k.d, s = RM ? 1 : p < .16 ? 1.9 - p / .16 * .9 : 1, a = p < .6 ? 1 : (1 - p) / .4;
    c.save(); c.globalAlpha = a; c.translate(k.x, k.y); c.rotate(-.18); c.scale(s, s);
    if (k.crack) {
      c.font = '400 30px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.lineWidth = 6; c.strokeStyle = '#FFFFFF'; c.strokeText(k.text, 0, -28);
      c.fillStyle = '#0A0E1A'; c.fillText(k.text, 0, -28);
    } else {
      const w = Math.max(64, 16 * String(k.text).length + 20);
      c.strokeStyle = '#FF2E88'; c.lineWidth = 4; c.fillStyle = 'rgba(10,14,26,.75)';
      c.beginPath();
      if (c.roundRect) c.roundRect(-w / 2, -20, w, 40, 8); else c.rect(-w / 2, -20, w, 40);
      c.fill(); c.stroke();
      c.font = '400 22px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = '#FF2E88'; c.fillText(k.text, 0, 1);
    }
    c.restore();
  }

  /* 眼睑 */
  if (FX.lid) {
    const k = FX.lid; k.t += dt;
    if (k.t >= k.d * 2.2) FX.lid = null;
    else {
      const p = Math.min(1, k.t / k.d), q = k.t > k.d ? clamp(1 - (k.t - k.d) / (k.d * 1.2), 0, 1) : 1;
      const h = k.r.h / 2 * p * q;
      c.fillStyle = '#04060C';
      c.fillRect(k.r.x, k.r.y, k.r.w, h); c.fillRect(k.r.x, k.r.y + k.r.h - h, k.r.w, h);
    }
  }

  /* 全屏闪光 */
  if (FX.flash) {
    const k = FX.flash; k.t += dt;
    if (k.t >= k.d) FX.flash = null;
    else {
      c.fillStyle = `rgba(${k.color},${(1 - k.t / k.d) * .22})`;
      c.fillRect(0, 0, W, H);
    }
  }

  /* glitch(窗口外的桌面空间) */
  if (FX.glitch > 0) {
    FX.glitch -= dt;
    const amt = clamp(FX.glitch, 0, 1);
    c.save();
    if (clipOutsideWindow(c, W, H)) {
      for (let i = 0; i < 5 * amt; i++) {
        const y = vr() * H, h = 2 + vr() * 14;
        c.fillStyle = i % 2 ? `rgba(63,199,255,${.10 * amt})` : `rgba(255,77,141,${.10 * amt})`;
        c.fillRect((vr() - .5) * 26 * amt, y, W, h);
      }
    }
    c.restore();
  }

  /* 浮动盈亏 */
  for (let i = FX.floats.length - 1; i >= 0; i--) {
    const f = FX.floats[i]; f.t += dt;
    if (f.t >= f.d) { FX.floats.splice(i, 1); continue; }
    const p = f.t / f.d, y = f.y - 84 * (1 - Math.pow(1 - p, 2.2));
    const a = p < .72 ? 1 : (1 - p) / .28, s = p < .1 ? .5 + p / .1 * .7 : 1.2 - Math.min(.2, (p - .1) * .5);
    c.save(); c.globalAlpha = a; c.translate(clamp(f.x, 90, W - 90), y); c.scale(s, s);
    c.font = '900 30px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.lineWidth = 7; c.strokeStyle = '#0A0E1A'; c.strokeText(f.text, 0, 0);
    c.fillStyle = f.color; c.fillText(f.text, 0, 0);
    c.restore();
  }

  /* 宠物跑过任务栏(物理世界,精灵图集 CC BY 4.0) */
  if (FX.cat) {
    const k = FX.cat; k.t += dt;
    const tb = document.getElementById('taskbar');
    const r = tb && tb.getClientRects().length ? appRect(tb) : { x: 0, y: H - 60, w: W, h: 46 };
    const p = k.t / k.d;
    if (p >= 1) FX.cat = null;
    else if (petImg.complete && petImg.naturalWidth) {
      const col = Math.floor(k.t * 10) % 8;
      const s = .55, dw = 192 * s, dh = 208 * s;
      const x = r.x - 60 + (r.w + 120) * p, y = r.y + r.h - dh * .82;
      c.drawImage(petImg, col * 192, 2 * 208, 192, 208, x, y, dw, dh);
    }
  }

  /* 震屏 */
  if (FX.shake > .2) {
    FX.shake *= Math.pow(.02, dt);
    const s = FX.shake;
    ($('#app') as HTMLElement).style.transform = `translate(${(vr() - .5) * s}px,${(vr() - .5) * s}px)`;
  } else if (FX.shake > 0) {
    FX.shake = 0;
    ($('#app') as HTMLElement).style.transform = '';
  }
}
