/* ============ 主控:屏幕流程 / K线渲染 / 日夜循环 / 输入 ============ */
import {
  $, $$, clamp, lerp, vr, yen, syen, wan, hhmm, dayName, paceAt, C, NDAYS, LAST,
  LINES, DISCLAIMER, rankTitle, pick, rnd, setModeEndless,
} from './config';
import {
  G, newGame, startDay, closeDay, tick, order, closePos, deposit, sellItem, withdraw,
  equity, upnl, liqMid, margin, levCap, effLev, canTrade, liveOK, locked, resources,
  awaken, breath, setEyes, resistUrge, breakdownUpdate, urgeUpdate, lockedTap, checkLiq,
  H, setEndSession, stepTicks, dayNews, itemsLeft, placeOrder, closeOrder, closeAll, orderPnl, usedMargin,
} from './core';
import {
  hud, say, react, faceStep, faceSnap, bubbleUpdate, mouthOpen, feedPost, modal, closeModal,
  rulesModal, openSheet, closeSheet, sheetRefresh, applySound, lockAnnounce, FACE, BUB,
} from './ui';
import { gauss, wan as wanF } from './config';
import {
  drawFX, splash, tape, toast, shake, fxCoins, fxTap, fxGlitch, fxClear, subsShow, appRect, fxHearts, FX,
} from './fx';
import { drawRoom, drawCat, drawItemIcon, WALL, setBingWall, refreshBing } from './art';
import { initDesktop, focusWindowById } from './desktop';
import { renderIcons, setIcon } from './icons';
import { TICKET, initTicket } from './ui';
import { initPet, petTick, petEvent, petGreeting, petImg } from './pet';
import { SFX, SND, AU, auInit, musicTick } from './audio';

/* ============ canvas 工具 ============ */
const CV: Record<string, HTMLCanvasElement> = {};
function setupCanvas(id: string) {
  const cv = document.getElementById(id) as HTMLCanvasElement;
  if (!cv) return cv;
  const fit = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.floor(cv.clientWidth * dpr));
    const h = Math.max(1, Math.floor(cv.clientHeight * dpr));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  };
  fit();
  (cv as any)._fit = fit;
  // 窗口拖拽缩放时画布实时重采样,不拉伸不模糊
  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(() => fit());
    ro.observe(cv);
  }
  CV[id.replace('cv-', '')] = cv;
  return cv;
}
function fitAll() { for (const k in CV) { const f = (CV[k] as any)._fit; if (f) f(); } }
window.addEventListener('resize', () => { fitAll(); });
export function modalOpen() {
  const m = $('#modal-mask'), s = $('#sheet-mask');
  return !!((m && !m.classList.contains('hidden')) || (s && !s.classList.contains('hidden')));
}

/* ============ 屏幕切换 ============ */
function show(name: string) {
  for (const s of ['title', 'game', 'night', 'end']) {
    const el = $('#screen-' + s);
    if (el) el.classList.toggle('hidden', s !== name);
  }
  requestAnimationFrame(() => fitAll());
}

/* ============ 钩子注入 ============ */
H.say = (t, d, p, think, who) => say(t, d ?? 2.5, p ?? 1, think ?? false, who ?? 'me');
H.think = (t, d) => say(t, d ?? 2.8, 2, true);
H.react = (m, d, p) => react(m, d ?? 1.6, p ?? 2);
H.feedPost = feedPost;
H.sheetRefresh = sheetRefresh;
H.openSheet = (b) => openSheet(!!b);
H.closeSheet = closeSheet;
H.lockAnnounce = lockAnnounce;
H.spreadFx = (text) => { splash(text, '', 'down mini'); shake(6); };
H.msPlay = msPlay;
H.finalize = finalize;

function msPlay(k: string) {
  const map: Record<string, [string, string]> = {
    ms50: ['50万', '第一个里程碑'], ms100: ['100万', '七位数!'], ms300: ['300万', '越来越快了'],
    ms1000: ['1000万', '千万!'], ms5000: ['5000万', '离一亿只差一步!'],
  };
  const [a, b] = map[k] || ['达成', ''];
  splash(a, b, 'win mini');
  fxCoins(26); SFX.win(2); shake(4);
  toast(`${a} 净值里程碑!`, '里程碑');
}

/* ============ K 线图(专业交易终端风格) ============ */
const VIEW = { lo: 0, hi: 0, init: false };
function drawChart() {
  const cv = CV.chart; if (!cv || !G) return;
  const c = cv.getContext('2d')!;
  const W = cv.width, Hh = cv.height, dpr = Math.min(2, window.devicePixelRatio || 1);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = '#121216'; c.fillRect(0, 0, W, Hh);
  const padR = 68 * dpr, padT = 12 * dpr, padB = 30 * dpr;
  const volH = (Hh - padT - padB) * .16;            // 成交量区
  const cw = Math.max(3 * dpr, 7 * dpr);
  const n = Math.floor((W - padR) / cw);
  const candles = G.candles.slice(Math.max(0, G.candles.length - n));

  // 视野范围
  let lo = Infinity, hi = -Infinity;
  for (const k of candles) { lo = Math.min(lo, k.l); hi = Math.max(hi, k.h); }
  const lm = liqMid();
  if (lm != null && G.pos) { lo = Math.min(lo, lm); hi = Math.max(hi, lm); }
  if (!isFinite(lo)) { lo = G.price * .999; hi = G.price * 1.001; }
  const pad = (hi - lo) * .1 || .01;
  lo -= pad; hi += pad;
  if (!VIEW.init) { VIEW.lo = lo; VIEW.hi = hi; VIEW.init = true; }
  VIEW.lo = lerp(VIEW.lo, lo, .12); VIEW.hi = lerp(VIEW.hi, hi, .12);
  const chartH = Hh - padT - padB - volH;
  const yP = (p: number) => padT + (VIEW.hi - p) / (VIEW.hi - VIEW.lo) * chartH;

  // 网格(细、专业)
  c.font = `${10.5 * dpr}px ${getVar('--f-mono')}`;
  c.textAlign = 'left'; c.textBaseline = 'middle';
  for (let i = 0; i <= 5; i++) {
    const p = VIEW.lo + (VIEW.hi - VIEW.lo) * i / 5, y = yP(p);
    c.strokeStyle = 'rgba(255,255,255,.07)'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(0, y); c.lineTo(W - padR, y); c.stroke();
    c.fillStyle = '#8A8A8E';
    c.fillText(p.toFixed(2), W - padR + 6 * dpr, y);
  }
  for (let i = candles.length - 1; i >= 0; i -= 40) {
    const x = i * cw + cw / 2;
    c.strokeStyle = 'rgba(255,255,255,.04)';
    c.beginPath(); c.moveTo(x, padT); c.lineTo(x, Hh - padB); c.stroke();
  }

  // 成交量(区间宽度代理)
  let maxV = 1e-9;
  for (const k of candles) maxV = Math.max(maxV, k.h - k.l);
  const volBase = Hh - padB;
  for (let i = 0; i < candles.length; i++) {
    const k = candles[i], x = i * cw + cw / 2;
    const v = (k.h - k.l) / maxV;
    c.fillStyle = k.c >= k.o ? 'rgba(255,75,92,.30)' : 'rgba(18,192,138,.30)';
    const bw = Math.max(2 * dpr, cw * .6);
    c.fillRect(x - bw / 2, volBase - v * volH * .92, bw, v * volH * .92);
  }
  c.strokeStyle = 'rgba(255,255,255,.1)';
  c.beginPath(); c.moveTo(0, volBase); c.lineTo(W - padR, volBase); c.stroke();

  // 蜡烛
  for (let i = 0; i < candles.length; i++) {
    const k = candles[i], x = i * cw + cw / 2;
    const up = k.c >= k.o;
    const col = up ? getVar('--up') : getVar('--down');
    c.strokeStyle = col; c.fillStyle = col; c.globalAlpha = .92;
    c.beginPath(); c.moveTo(x, yP(k.h)); c.lineTo(x, yP(k.l)); c.lineWidth = Math.max(1, dpr * .9); c.stroke();
    const y0 = yP(k.o), y1 = yP(k.c);
    const bw = Math.max(2 * dpr, cw * .62);
    c.fillRect(x - bw / 2, Math.min(y0, y1), bw, Math.max(1.2 * dpr, Math.abs(y1 - y0)));
  }
  c.globalAlpha = 1;

  // 每张订单:持仓线 + 爆仓价标记
  for (const o of G.orders) {
    const y = yP(o.avg);
    c.setLineDash([5 * dpr, 4 * dpr]);
    c.strokeStyle = o.dir > 0 ? 'rgba(255,75,92,.6)' : 'rgba(18,192,138,.6)';
    c.lineWidth = 1 * dpr;
    c.beginPath(); c.moveTo(0, y); c.lineTo(W - padR, y); c.stroke();
    c.setLineDash([]);
    c.fillStyle = o.dir > 0 ? 'rgba(255,75,92,.85)' : 'rgba(18,192,138,.85)';
    c.fillText(`#${o.id} ${o.dir > 0 ? '多' : '空'} ${o.avg.toFixed(3)} · ${wan(o.q * o.avg)} ×${o.lev}`, 6 * dpr, y - 8 * dpr);
    // 单笔爆仓价:黄黑警示刻线
    const ly = yP(o.liq);
    if (ly > padT && ly < Hh - padB) {
      c.save();
      c.beginPath(); c.rect(0, ly - 2.5 * dpr, W - padR, 5 * dpr); c.clip();
      for (let x = -20; x < W; x += 10 * dpr) {
        c.fillStyle = (Math.floor(x / (10 * dpr)) % 2) ? '#FFD21A' : '#2A2200';
        c.fillRect(x, ly - 2.5 * dpr, 5 * dpr, 5 * dpr);
      }
      c.restore();
    }
  }
  if (G.orders.length) {
    const worst = G.orders.reduce((w: any, o: any) => (!w || Math.abs(o.liq - G.price) < Math.abs(w.liq - G.price)) ? o : w, null);
    if (worst) {
      const ly = yP(worst.liq);
      if (ly > padT && ly < Hh - padB) {
        c.fillStyle = '#B25000'; c.font = `bold ${9.5 * dpr}px ${getVar('--f-mono')}`;
        c.fillText('爆仓价 ' + worst.liq.toFixed(3), 6 * dpr, ly - 7 * dpr);
      }
    }
  }

  // 当前价
  const py = yP(G.price);
  const upNow = G.candles.length > 1 && G.price >= G.candles[G.candles.length - 1].o;
  c.strokeStyle = upNow ? getVar('--up') : getVar('--down');
  c.setLineDash([2 * dpr, 3 * dpr]); c.lineWidth = 1 * dpr;
  c.beginPath(); c.moveTo(0, py); c.lineTo(W - padR, py); c.stroke();
  c.setLineDash([]);
  const tagW = padR - 8 * dpr;
  c.fillStyle = upNow ? getVar('--up') : getVar('--down');
  c.fillRect(W - padR + 2 * dpr, py - 9 * dpr, tagW, 18 * dpr);
  c.fillStyle = '#FFFFFF'; c.font = `bold ${11 * dpr}px ${getVar('--f-mono')}`;
  c.textAlign = 'center';
  c.fillText(G.price.toFixed(2), W - padR + 2 * dpr + tagW / 2, py);
  c.textAlign = 'left';

  // 新闻标记(底部小刻度)
  c.font = `${9 * dpr}px ${getVar('--f-mono')}`;
  for (const e of G.evs) {
    const idx = Math.floor(e.min / 2.5 / 8);
    const x = (idx - (G.candles.length - candles.length)) * cw + cw / 2;
    if (x < 0 || x > W - padR) continue;
    c.fillStyle = e.done ? 'rgba(255,210,26,.28)' : 'rgba(255,210,26,.7)';
    c.fillText('★'.repeat(Math.min(5, e.stars)), x - 5 * dpr, Hh - padB + 14 * dpr);
  }
}
function getVar(name: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || '#fff';
}

/* ============ 角色面板已移除:情绪由桌面层表达 ============ */

/* ============ 夜晚场景 ============ */
function drawNightScene() {
  const cv = CV.spark; if (!cv) return;
  const c = cv.getContext('2d')!;
  const W = cv.width, Hh = cv.height, dpr = Math.min(2, window.devicePixelRatio || 1);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, W, Hh);
  // 当日曲线
  const s = G.dstat;
  const pts = G.curve.slice(s ? s.curve0 : 0);
  if (s) pts.unshift(s.eq0);
  if (G.night && G.night.eq != null) pts.push(Math.max(1, G.night.eq));
  if (pts.length < 2) pts.push(equity(), equity());
  let lo = Math.min(...pts), hi = Math.max(...pts);
  const pad = (hi - lo) * .15 || 1;
  lo -= pad; hi += pad;
  const X = (i: number) => (i / (pts.length - 1)) * W;
  const Y = (v: number) => Hh - (v - lo) / (hi - lo) * (Hh * .82) - Hh * .09;
  // 渐变填充
  const grad = c.createLinearGradient(0, 0, 0, Hh);
  grad.addColorStop(0, 'rgba(79,179,255,.3)'); grad.addColorStop(1, 'rgba(79,179,255,0)');
  c.beginPath(); c.moveTo(0, Hh);
  pts.forEach((v: number, i: number) => c.lineTo(X(i), Y(v)));
  c.lineTo(W, Hh); c.closePath();
  c.fillStyle = grad; c.fill();
  c.beginPath();
  pts.forEach((v: number, i: number) => i ? c.lineTo(X(i), Y(v)) : c.moveTo(X(i), Y(v)));
  c.strokeStyle = '#4FB3FF'; c.lineWidth = 2.5 * dpr;
  c.shadowColor = 'rgba(22,104,227,.5)'; c.shadowBlur = 10;
  c.stroke();
  c.shadowBlur = 0;
  // 目标节奏线
  const pace = paceAt(G.day);
  if (pace > lo && pace < hi) {
    c.setLineDash([6 * dpr, 5 * dpr]);
    c.strokeStyle = 'rgba(255,194,70,.8)';
    c.beginPath(); c.moveTo(0, Y(pace)); c.lineTo(W, Y(pace)); c.stroke();
    c.setLineDash([]);
    c.fillStyle = '#FFC246'; c.font = `${11 * dpr}px monospace`;
    c.fillText('今日目标 ' + wan(pace), 8 * dpr, Y(pace) - 6 * dpr);
  }
  // 事件标记
  for (const m of G.marks) {
    if (m.i < 0 || m.i >= pts.length) continue;
    c.fillStyle = m.k === 'liq' ? '#FF4B5C' : '#FF4D8D';
    c.beginPath(); c.arc(X(m.i), Y(pts[m.i]), 4 * dpr, 0, 6.3); c.fill();
  }
}
function drawCatPanel() {
  const cv = CV['cat-night']; if (!cv) return;
  const c = cv.getContext('2d')!;
  const W = cv.width, Hh = cv.height;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, W, Hh);
  const g = c.createRadialGradient(W / 2, Hh / 2, 10, W / 2, Hh / 2, W);
  g.addColorStop(0, 'rgba(0,229,255,.10)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.fillRect(0, 0, W, Hh);
  // 桌宠「臭臭”静息动画帧(CC BY 4.0 · l-yanjunnn/chouchou-codex-pet)
  const img = petImg;
  if (img.complete && img.naturalWidth) {
    const col = Math.floor(performance.now() / 220) % 8;
    const s = Math.min(W / 192, Hh / 208) * 1.15;
    const dw = 192 * s, dh = 208 * s;
    c.drawImage(img, col * 192, 0, 192, 208, (W - dw) / 2, (Hh - dh) / 2, dw, dh);
  }
}
function drawCurveEnd() {
  const cv = CV.curve; if (!cv || !G) return;
  const c = cv.getContext('2d')!;
  const W = cv.width, Hh = cv.height, dpr = Math.min(2, window.devicePixelRatio || 1);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, W, Hh);
  const pts = G.curve.length > 1 ? G.curve : [C.BAL0, equity()];
  const lo = Math.min(...pts, C.BAL0), hi = Math.max(...pts, C.BAL0, 1);
  const X = (i: number) => (i / (pts.length - 1)) * W;
  const Y = (v: number) => Hh - (Math.log10(Math.max(1, v)) - Math.log10(Math.max(1, lo))) / (Math.log10(Math.max(1, hi)) - Math.log10(Math.max(1, lo)) + .001) * (Hh * .8) - Hh * .1;
  c.beginPath();
  pts.forEach((v: number, i: number) => i ? c.lineTo(X(i), Y(v)) : c.moveTo(X(i), Y(v)));
  c.strokeStyle = '#3BE3AE'; c.lineWidth = 2.5 * dpr; c.shadowColor = 'rgba(18,160,94,.5)'; c.shadowBlur = 10;
  c.stroke(); c.shadowBlur = 0;
  // 目标线
  c.setLineDash([6 * dpr, 5 * dpr]);
  c.strokeStyle = 'rgba(255,194,70,.8)';
  c.beginPath(); c.moveTo(0, Y(C.GOAL)); c.lineTo(W, Y(C.GOAL)); c.stroke();
  c.setLineDash([]);
  c.fillStyle = '#FFC246'; c.font = `${11 * dpr}px monospace`;
  c.fillText('一亿目标', 8 * dpr, Y(C.GOAL) - 6 * dpr);
  for (const m of G.marks) {
    if (m.i < 0 || m.i >= pts.length) continue;
    c.fillStyle = m.k === 'liq' ? '#FF4B5C' : '#FF4D8D';
    c.beginPath(); c.arc(X(m.i), Y(pts[m.i]), 4 * dpr, 0, 6.3); c.fill();
  }
}

/* ============ 日流程 ============ */
function beginRun(continueRun = false) {
  if (!continueRun) { newGame(); G.endless = MODE === 'endless'; setModeEndless(G.endless); }
  hideTempOverlays();
  closeModal(); closeSheet();
  fxClear();
  show('game');
  G.screen = 'game';
  if (!continueRun) openDay(0);
}
/* 清理上一局残留的临时浮层(QTE/崩溃/闭眼),避免弹窗滞留到新一局 */
function hideTempOverlays() {
  $('#qte')?.classList.add('hidden');
  $('#breakdown')?.classList.add('hidden');
  $('#eyes-cover')?.classList.add('hidden');
}
function openDay(d: number) {
  hideTempOverlays();
  G.screen = 'game';
  show('game');
  startDay(d);
  petEvent('day');
  VIEW.init = false;
  feedPost('news', `【开盘】${dayName(d)} · 盘面:${G.dm.name}`);
  // 晨报
  const news = dayNews(d).map((e: any) => `<li>${hhmm(e.min)} <b>${e.plain}</b> ★${e.stars} ${e.fx}${e.f ? ' · 预期 ' + e.f : ''}</li>`).join('');
  const line = (LINES.day[d] || '').replace('{ev}', '');
  modal(
    `${dayName(d)} · 晨报`,
    `<p style="color:var(--cyan);letter-spacing:1px">${line}</p>
     <p>盘面性格:<b style="color:var(--magenta)">${G.dm.name}</b> —— ${G.dm.tip}</p>
     <ul>${news}</ul>
     <p class="keys">净值 ${yen(equity())} · 目标进度线 ${wan(paceAt(d))} · 生活费 ${yen(G.acct.cash)}</p>`,
    [{ t: '开盘!', primary: true, fn: () => { closeModal(); SFX.page(); say(line, 3, 2); } }],
  );
}
function endSession() {
  const g = G;
  if (g.sessionOver) return;
  g.sessionOver = true;
  if (g.speed > 1) g.speed = 1;
  const row = closeDay();
  toast(`${dayName(g.day)} 收盘 · ${syen(row ? row.pnl : 0)}`, '收盘');
  setTimeout(() => goNight(), 600);
}
setEndSession(endSession);

function goNight() {
  const g = G;
  g.screen = 'night';
  show('night');
  petEvent('sleep');
  saveRun();
  ($('#n-title') as HTMLElement).textContent = `${dayName(g.day)} · 收盘`;
  const s = g.dstat, row = g.hist[g.day];
  const stats = [
    ['今日盈亏', syen(row ? row.pnl : 0), (row && row.pnl >= 0) ? 'var(--down)' : 'var(--up)'],
    ['净值', yen(equity()), 'var(--cyan)'],
    ['交易次数', String(s ? s.trades : 0), 'var(--text)'],
    ['胜/负', `${s ? s.wins : 0}/${s ? s.losses : 0}`, 'var(--text)'],
    ['爆仓', String(s ? s.liq : 0), 'var(--magenta)'],
    ['入金', yen(s ? s.dep : 0), 'var(--magenta)'],
    ['理智最低', String(s ? Math.round(s.sanMin) : 0), 'var(--cyan)'],
    ['今日目标', row && row.hit ? '达成!' : wan(paceAt(g.day)), row && row.hit ? 'var(--hazard)' : 'var(--dim)'],
  ];
  ($('#n-stats') as HTMLElement).innerHTML = stats
    .map(([a, b, col]) => `<div class="nstat"><small>${a}</small><b style="color:${col}">${b}</b></div>`).join('');
  const verdict = row && row.hit
    ? '今天守住了目标线。她盯着屏幕,久久没有说话。'
    : (row && row.pnl >= 0 ? '小赚离场。她决定奖励自己一碗泡面。' : '今天又是被教育的一天。但明天,还有明天的 K 线。');
  ($('#n-say') as HTMLElement).textContent = verdict;
  const holdBtn = $('#btn-n-close') as HTMLElement;
  if (G.pos) {
    holdBtn.classList.remove('hidden');
    ($('#btn-sleep') as HTMLElement).textContent = '扛单睡觉 →';
    ($('#n-say') as HTMLElement).textContent = '单子还开着……醒来的时候,会是天国,还是地狱?';
  } else {
    holdBtn.classList.add('hidden');
    ($('#btn-sleep') as HTMLElement).textContent = '睡觉 →';
  }
  drawNightScene();
}
function nightClose() {
  if (!G.pos) return;
  closePos('night');
  G.night = { eq: equity() };
  ($('#n-say') as HTMLElement).textContent = '平仓了。今晚可以睡个安稳觉。';
  $('#btn-n-close')!.classList.add('hidden');
  ($('#btn-sleep') as HTMLElement).textContent = '睡觉 →';
  drawNightScene();
}
function sleep() {
  const g = G;
  // 房租
  const rent = 2000;
  if (g.acct.cash >= rent) { g.acct.cash -= rent; }
  else { g.acct.bal = Math.max(0, g.acct.bal - rent); }
  toast(`房租 -${yen(rent)}`, '支出');
  // 持仓过夜:跳空风险——醒来可能是天堂,也可能是地狱
  if (g.pos) {
    const before = equity();
    const gap = gauss() * .0045 * (g.dm ? g.dm.vol : 1);
    g.price *= 1 + gap;
    checkLiq(g.price, g.price);
    if (g.pos) {
      const d = equity() - before;
      toast(`隔夜跳空:${syen(d)}`, '过夜');
      say(d >= 0 ? '醒来就是天堂!判断是对的!' : '醒来就是地狱……这就是扛单的代价。', 3, 2);
      react(d >= 0 ? 'happy' : 'despair', 2, 3);
    }
  }
  if (g.over) return;
  if (!g.endless && g.day >= LAST) { finalize('out'); return; }
  openDay(g.day + 1);
}
/* ============ 结局 ============ */
function finalize(kind: string) {
  const g = G;
  if (g.screen === 'end') return;
  hideTempOverlays();
  g.screen = 'end';
  g.over = true;
  show('end');
  const total = equity(), profit = total - C.BAL0;
  const win = kind === 'win';
  ($('#end-title') as HTMLElement).textContent = win ? '一亿达成 · YOU WIN' : kind === 'bust' ? '归零 · GAME OVER' : '十天结算 · FINAL';
  ($('#end-rank') as HTMLElement).textContent = rankTitle(kind, profit);
  const text = kind === 'win'
    ? '十天,十万到一亿。零关掉交易终端,窗外的霓虹雨还在下。她知道,自己大概再也回不去正常的人生了。'
    : kind === 'bust'
      ? '屏幕暗下去,数字停在了原点之下。她看了很久,然后开始笑。笑着笑着,眼泪就下来了。'
      : '十天结束了。没有一亿,但她还站在这座城市里。K 线明天还会继续,而她,已经学会了敬畏。';
  ($('#end-text') as HTMLElement).textContent = text;
  const s = g.stats;
  const rows = [
    ['最终净值', yen(total)], ['总盈亏', syen(profit)], ['交易次数', String(s.trades)],
    ['盈利次数', String(s.wins)], ['爆仓次数', String(s.liq)], ['累计入金', yen(s.depSum)],
    ['最赚一单', syen(s.maxWin)], ['最亏一单', syen(s.maxLoss)], ['觉醒次数', String(s.awk)],
    ['精神崩溃', String(s.brk)], ['卖飞次数', String(s.fomo)], ['最长连胜', String(s.bestStreak)],
    ['大逆转', String(s.comebacks)], ['臭臭捣乱', String(s.catHits)], ['高峰净值', yen(s.peakEq)],
  ];
  ($('#end-stats') as HTMLElement).innerHTML = rows
    .map(([a, b]) => `<div class="nstat"><small>${a}</small><b>${b}</b></div>`).join('');
  try { localStorage.removeItem('neon-lever-save'); } catch (e) { }
  if (win) { fxCoins(60); SFX.win(5); } else SFX.lose();
  requestAnimationFrame(() => requestAnimationFrame(drawCurveEnd));
}

/* ============ 存档 ============ */
function saveRun() {
  try {
    if (G && !G.over && (G.day > 0 || G.screen === 'night')) {
      localStorage.setItem('neon-lever-save', JSON.stringify({ G, VIEW: { init: false } }));
    }
  } catch (e) { }
}
function peekSave() {
  try {
    const j = JSON.parse(localStorage.getItem('neon-lever-save') || 'null');
    return j && j.G && !j.G.over ? { day: j.G.day } : null;
  } catch (e) { return null; }
}
function loadSave() {
  try {
    const j = JSON.parse(localStorage.getItem('neon-lever-save') || 'null');
    if (!j || !j.G || j.G.over) return false;
    // 恢复状态
    newGame();
    Object.assign(G, j.G);
    G.paused = false; G.urge = null; G.brk = 0; G.brkFlash = 0;
    return true;
  } catch (e) { return false; }
}

/* ============ 输入 ============ */
function setLev(v: number) {
  if (!liveOK() || locked()) return;
  G.lev = Math.min(v, levCap());
  SFX.stamp();
  toast(`杠杆 ×${G.lev}`, '杠杆');
}
function toggleFast() {
  if (!liveOK()) return;
  if (newsSoon2()) { toast('大新闻要来了,不能快进'); SFX.err(); return; }
  G.speed = G.speed >= 8 ? 1 : G.speed * 2;
  toast(`速度 ×${G.speed}`, '时间');
}
function newsSoon2() {
  return G.evs.some((e: any) => !e.done && e.stars >= 3 && e.min - G.minute <= 40 && e.min > G.minute);
}
function togglePause() {
  if (!G || G.screen !== 'game') return;
  G.paused = !G.paused;
  toast(G.paused ? '已暂停' : '继续', '暂停');
}
function actLong() {
  if (locked()) { lockedTap($('#btn-long')); return; }
  if (!canTrade()) { SFX.err(); return; }
  auInit();
  if (order(1)) { toast('买入委托已提交', '委托'); }
}
function actShort() {
  if (locked()) { lockedTap($('#btn-short')); return; }
  if (!canTrade()) { SFX.err(); return; }
  auInit();
  if (order(-1)) { toast('卖出委托已提交', '委托'); }
}
function actClose() {
  if (locked()) { lockedTap($('#btn-close')); return; }
  if (!canTrade()) { SFX.err(); return; }
  auInit();
  if (!G.orders.length) { toast('现在没有持仓'); SFX.err(); return; }
  closeAll('me');
}
function fxArrowsSafe(sel: string, dir: number) { /* 软件内不做粒子特效:情绪特效在软件之外 */ }

function toggleCC() {
  const root = document.documentElement;
  const west = root.getAttribute('data-cc') === 'west';
  root.setAttribute('data-cc', west ? 'cn' : 'west');
  const b = $('#btn-cc');
  if (b) {
    setIcon(b, 'arrow-left-right');
    (b as HTMLElement).title = west ? '红涨绿跌' : '绿涨红跌';
  }
  SFX.click();
}
function bindInputs() {
  const click = (id: string, fn: () => void, silent = false) => {
    const el = $(id);
    if (!el) return;
    el.addEventListener('click', (e: MouseEvent) => {
      if (!silent) { SFX.tap(); fxTap(e.clientX, e.clientY, false); }
      auInit();
      fn();
    });
  };
  click('#btn-start', () => { beginRun(false); });
  click('#btn-continue', () => {
    if (loadSave()) { show('game'); G.screen = G.screen === 'night' ? 'night' : 'game'; if (G.screen === 'night') goNight(); else say('继续。K 线还在等我。', 2.5); }
    else toast('没有可用的存档');
  });
  click('#btn-help', () => rulesModal());
  click('#btn-cc', () => toggleCC());
  click('#btn-snd', () => {
    SND.sound = !SND.sound;
    if (SND.sound) { auInit(); } else if (AU.mus && AU.ctx) AU.mus.gain.setTargetAtTime(0, AU.ctx.currentTime, .1);
    applySound(true);
  });
  click('#btn-mute', () => {
    SND.sound = !SND.sound;
    if (SND.sound) auInit();
    applySound(true);
  });
  click('#btn-fast', () => toggleFast());
  click('#btn-pause', () => togglePause());
  click('#btn-long', () => actLong());
  click('#btn-short', () => actShort());
  click('#btn-close', () => actClose());
  click('#btn-dep', () => { if (locked()) { lockedTap($('#btn-dep')); return; } openSheet(); });
  click('#btn-breath', () => {
    if (G && G.urge) { resistUrge(); return; }
    if (locked()) { lockedTap($('#btn-breath')); return; }
    breath();
  });
  click('#btn-eyes', () => {
    if (locked()) { lockedTap($('#btn-eyes')); return; }
    setEyes(!G.eyes);
  });
  click('#btn-awk', () => { if (locked()) { lockedTap($('#btn-awk')); return; } awaken(); });
  click('#btn-resist', () => resistUrge());
  click('#btn-n-close', () => nightClose());
  click('#btn-sleep', () => sleep());
  click('#btn-restart', () => { beginRun(false); });
  click('#btn-totitle', () => { G.screen = 'title'; show('title'); });
  // 微信聊天发送
  const sendChat = () => {
    const input = $('#chat-input') as HTMLTextAreaElement | null;
    if (!input) return;
    const text = input.value.trim();
    if (!text) return;
    input.value = '';
    feedPost('me', text);
    SFX.click();
    const replies = ['哈哈哈', '兄弟会说话就多说点', '1', '群主快看他', '这话说得,我竟无言以对', '懂了,这就反着做', '+1', '别奶了别奶了', '这话我爱听', '你清醒一点'];
    setTimeout(() => { if (G) feedPost('rand', pick(replies)); }, 1200 + Math.random() * 1800);
  };
  const chatSend = $('#chat-send');
  if (chatSend) chatSend.addEventListener('click', sendChat);
  const chatInput = $('#chat-input') as any;
  if (chatInput) chatInput.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChat(); }
  });
  click('#modal-x', () => closeModal());
  click('#sheet-x', () => closeSheet());
  for (const b of $$('.lev')) {
    b.addEventListener('click', (e: MouseEvent) => {
      SFX.tap(); fxTap(e.clientX, e.clientY);
      setLev(Number(b.getAttribute('data-lev')));
    });
  }
  // 键盘
  window.addEventListener('keydown', (e: KeyboardEvent) => {
    if (G && G.screen !== 'game') return;
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', ' '].includes(k)) e.preventDefault();
    if (k === 'arrowup') placeOrder(1, TICKET.amount, G.lev, 'me');
    else if (k === 'arrowdown') placeOrder(-1, TICKET.amount, G.lev, 'me');
    else if (k === ' ') actClose();
    else if (k >= '1' && k <= '5') setLev([100, 500, 1000, 2000, 3000][Number(k) - 1]);
    else if (k === 'd') { if (locked()) lockedTap($('#btn-dep')); else openSheet(); }
    else if (k === 'b') { if (G && G.urge) resistUrge(); else breath(); }
    else if (k === 'e') setEyes(!G.eyes);
    else if (k === 'a') awaken();
    else if (k === 'f') toggleFast();
    else if (k === 'p') togglePause();
    else if (k === 'escape') { closeModal(); closeSheet(); }
  });
}

/* ============ 模式选择:十天挑战 / 无限模式 ============ */
let MODE: 'classic' | 'endless' = 'classic';
function applyModeUI() {
  for (const b of $$('.mode-row .chip')) b.classList.toggle('on', (b as HTMLElement).dataset.mode === MODE);
  const tg = document.querySelector('#screen-title .tagline') as HTMLElement | null;
  if (tg) tg.textContent = MODE === 'endless' ? '无限 · 一亿 · 别爆仓' : '十天 · 一亿 · 别爆仓';
  const goal = document.getElementById('w-date');
  if (goal) goal.textContent = MODE === 'endless' ? '目标:无限模式,冲一亿' : '目标:十天赚到一亿';
}
function initModeSelect() {
  try { const m = localStorage.getItem('nl-mode'); if (m === 'endless' || m === 'classic') MODE = m; } catch (e) { }
  applyModeUI();
  for (const b of $$('.mode-row .chip')) {
    b.addEventListener('click', () => {
      MODE = ((b as HTMLElement).dataset.mode === 'endless') ? 'endless' : 'classic';
      applyModeUI();
      try { localStorage.setItem('nl-mode', MODE); } catch (e) { }
    });
  }
}

/* ============ iOS 手机壳(主屏 / App / 设置) ============ */
function iosGoHome() {
  document.body.classList.remove('app-trade', 'app-chat');
  $('#ios-settings')?.classList.add('hidden');
}
function iosOpenApp(app: string) {
  if (app === 'settings') { $('#ios-settings')?.classList.remove('hidden'); return; }
  const act: Record<string, string> = {
    help: 'help', about: 'about', deposit: 'deposit', calendar: 'calendar', wallpaper: 'wall:bing-next',
  };
  if (act[app]) { onOsAction(act[app]); return; }
  document.body.classList.remove('app-trade', 'app-chat');
  if (app === 'trade') document.body.classList.add('app-trade');
  else if (app === 'chat') document.body.classList.add('app-chat');
}
/* 即按即触发:解决 iOS WebView 对 click 的偶发吞失/延迟;同一手势只触发一次 */
function tap(el: Element | null, fn: () => void) {
  if (!el) return;
  let armed = false;
  el.addEventListener('pointerdown', (e: Event) => {
    if ((e as PointerEvent).button != null && (e as PointerEvent).button !== 0) return;
    armed = true;
    fn();
  });
  el.addEventListener('click', () => {
    if (armed) { armed = false; return; } // pointerdown 已处理,忽略合成 click
    fn(); // 键盘/辅助技术触发的 click 仍然生效
  });
}

function initMobileShell() {
  for (const b of $$('.app-icon')) {
    tap(b, () => iosOpenApp((b as HTMLElement).dataset.app || 'trade'));
  }
  tap($('#home-indicator'), iosGoHome);
  for (const b of $$('.ios-back')) tap(b, iosGoHome);
  tap($('#ios-set-done'), () => $('#ios-settings')?.classList.add('hidden'));
  tap($('#ios-search'), () => toast('这里没有可搜索的内容~', '搜索'));
  // 所有 [data-mk] 动作按钮(设置 Sheet / App 动作条)
  for (const b of $$('[data-mk]')) {
    tap(b, () => onOsAction((b as HTMLElement).dataset.mk || ''));
  }
  // App 内 Tab 切换(下单/订单/账户)——按下即切
  document.body.dataset.mtab = 'order';
  for (const b of $$('#app-tabs [data-mtab]')) {
    tap(b, () => {
      document.body.dataset.mtab = (b as HTMLElement).dataset.mtab || 'order';
      for (const x of $$('#app-tabs [data-mtab]')) x.classList.remove('on');
      b.classList.add('on');
    });
  }
  // 主屏小组件/状态栏同步(桌面小组件仍在更新,这里镜像其值)
  setInterval(() => {
    const t = $('#ib-time');
    if (t) t.textContent = hhmm(G ? G.minute : 0);
    const copy = (src: string, dst: string) => {
      const a = document.getElementById(src), z = document.getElementById(dst);
      if (a && z) z.textContent = a.textContent;
    };
    copy('w-mood', 'hw-cond'); copy('w-moodtip', 'hw-tip');
    copy('w-gday', 'hw-red'); copy('w-daynum', 'hw-num'); copy('w-goal', 'hw-grey');
    if (G) {
      const sf = $('#san-fill') as HTMLElement | null;
      if (sf) sf.style.width = clamp(G.san, 0, 100) + '%';
      const st = $('#san-txt'); if (st) st.textContent = String(Math.round(G.san));
      const ab = document.querySelector('#app-actions button[data-mk="awaken"]') as HTMLButtonElement | null;
      if (ab) ab.disabled = !(G && G.rev >= 100);
    }
  }, 500);
  // 手机启动 = 直接全屏打开交易 App(与手机 App 启动一致)
  if (window.matchMedia('(max-width: 860px)').matches) iosOpenApp('trade');
}

/* ============ 主循环 ============ */
let last = 0, acc = 0, skyT = 0;
function frame(now: number) {
  requestAnimationFrame(frame);
  const dt = Math.min(.1, (now - last) / 1000 || 0);
  last = now;
  const t = now / 1000;

  if (G) {
    if (G.screen === 'game' && !G.paused && !G.sessionOver && !G.over && !modalOpen()) {
      const speed = G.speed || 1;
      const slow = G.slowmo > 0 ? 1 + G.slowmo : 1;
      acc += dt * 1000;
      const interval = C.TICK * 1000 * slow / speed;
      let n = 0;
      while (acc >= interval && n < 60) {
        acc -= interval;
        tick();
        n++;
        if (G.sessionOver || G.over) break;
      }
      if (G.slowmo > 0) G.slowmo = Math.max(0, G.slowmo - dt * .6);
      if (G.breathCD > 0) G.breathCD = Math.max(0, G.breathCD - dt);
      if (G.lagT > 0) G.lagT = Math.max(0, G.lagT - dt);
      if (G.brk > 0) breakdownUpdate(dt);
      urgeUpdate(dt);
      if (G.brkCD > 0) G.brkCD = Math.max(0, G.brkCD - dt);
    }
    faceStep(dt);
    bubbleUpdate(dt);
    try { hud(); } catch (err) { console.error('HUDERR', (err as Error).message); }
  }

  // 桌面壁纸(情绪光晕)
  if (skyT <= 0) {
    skyT = .1;
    const sky = CV.sky;
    if (sky) {
      let glow = '#3FC7FF', inten = .25;
      if (G && G.screen !== 'title') {
        const u = upnl();
        glow = G.awk ? '#54FF9F' : (G.pos ? (u >= 0 ? '#FF4B5C' : '#12C08A') : '#3FC7FF');
        inten = clamp(.22 + (G.pos ? Math.abs(u) / Math.max(1, G.acct.bal) * 2.2 : 0) + G.danger * .8, 0, 1);
      }
      drawRoom(sky, sky.width, sky.height, t, glow, inten);
    }
  } else skyT -= dt;

  if (G && G.screen === 'game') {
    // 画布尺寸自校准(窗口拖拽/缩放后立即重采样,不拉伸)
    const cc = CV.chart;
    if (cc && (cc.width !== cc.clientWidth || cc.height !== cc.clientHeight)) {
      const f = (cc as any)._fit; if (f) f();
    }
    try { drawChart(); } catch (err) { console.error('DRAWERR', (err as Error).message); }
  }
  if (G && G.screen === 'night') { drawNightScene(); drawCatPanel(); }
  petTick(dt);

  const fxCv = document.getElementById('cv-fx') as HTMLCanvasElement;
  if (fxCv) {
    if (fxCv.width !== fxCv.clientWidth || fxCv.height !== fxCv.clientHeight) {
      fxCv.width = fxCv.clientWidth; fxCv.height = fxCv.clientHeight;
    }
    drawFX(dt, fxCv, {
      san: G ? G.san : 100, danger: G ? G.danger : 0, eyes: G ? G.eyes : false,
      brk: G ? G.brk : 0, brkD: G ? G.brkD : 1, brkFlash: G ? G.brkFlash : 0,
      inGame: !!G && G.screen === 'game', chartSel: '#cv-chart', girlSel: '#app-window',
    });
  }

  // 音乐
  const want = !G || G.screen === 'title' ? 'title'
    : G.screen === 'night' ? 'night'
      : G.screen === 'end' ? (G.lastEndGood ? 'endGood' : 'endBad')
        : G.awk ? 'awaken' : 'trade';
  const tens = G && G.screen === 'game' && G.pos && !G.awk
    ? clamp(Math.max(G.danger * 1.15, G.danger > .4 ? .8 : .2 * G.danger), 0, 1) : 0;
  musicTick(want, {
    locked: !!(G && G.screen === 'game' && G.brk > 0),
    quiet: !!(G && G.screen === 'game' && (G.paused)),
    tens,
  });
}

/* ============ OS 菜单动作 ============ */
function onOsAction(k: string) {
  switch (k) {
    case 'help': rulesModal(); break;
    case 'risk': modal('风险提示', DISCLAIMER.map(s => `<p>${s}</p>`).join(''), [{ t: '知道了', primary: true, fn: closeModal }]); break;
    case 'about': modal('关于', '<p><b>《零点杠杆 NEON LEVER》</b>—— 十天,一亿,别爆仓。</p><p>纯属虚构的高杠杆交易模拟,玩法致敬经典。请勿模仿。</p><p style="color:#8A8A8E;font-size:11px">图标库:lucide(MIT)<br>壁纸:Bing 每日图片(© 各摄影师/Microsoft)</p>', [{ t: '好', primary: true, fn: closeModal }]); break;
    case 'cc': toggleCC(); break;
    case 'newgame':
      newGame(); fxClear(); closeModal(); closeSheet();
      show('game'); G.screen = 'game'; openDay(0); break;
    case 'deposit': openSheet(); break;
    case 'totitle':
      G.screen = 'title'; show('title'); closeModal(); closeSheet(); break;
    case 'long': actLong(); break;
    case 'short': actShort(); break;
    case 'close-pos': actClose(); break;
    case 'breath': breath(); break;
    case 'eyes': setEyes(!G.eyes); break;
    case 'awaken': awaken(); break;
    case 'fast': toggleFast(); break;
    case 'pause': togglePause(); break;
    case 'calendar': {
      const news = dayNews(G.day).map((e: any) => `<li>${hhmm(e.min)} <b>${e.plain}</b> ★${e.stars} ${e.fx}${e.f ? ' · 预期 ' + e.f : ''}</li>`).join('');
      modal(`${dayName(G.day)} · 今日日程`, `<ul>${news}</ul>`, [{ t: '好', primary: true, fn: closeModal }]);
      break;
    }
    case 'sound':
      SND.sound = !SND.sound;
      if (SND.sound) { auInit(); } else if (AU.mus && AU.ctx) AU.mus.gain.setTargetAtTime(0, AU.ctx.currentTime, .1);
      applySound(true);
      toast(SND.sound ? '声音:开' : '声音:关', '设置');
      break;
  }
  if (k.startsWith('wall:')) {
    const sub = k.slice(5);
    if (sub === 'bing') {
      let idx = 0;
      try { idx = Number(localStorage.getItem('nl-bing-idx') || 0) || 0; } catch (e) { }
      const title = setBingWall(idx);
      toast(`壁纸已更换:Bing · ${title}${WALL.credit ? '\n' + WALL.credit : ''}`, '显示');
    } else if (sub === 'bing-next') {
      let idx = 0;
      try { idx = Number(localStorage.getItem('nl-bing-idx') || 0) || 0; } catch (e) { }
      idx = (idx + 1) % 8;
      try { localStorage.setItem('nl-bing-idx', String(idx)); } catch (e) { }
      const title = setBingWall(idx);
      toast(`壁纸已换:Bing · ${title}${WALL.credit ? '\n' + WALL.credit : ''}`, '显示');
    } else {
      WALL.theme = sub;
      WALL.img = '';
    }
    try { localStorage.setItem('nl-wall', WALL.theme); } catch (e) { }
  }
  if (k.startsWith('win:')) focusWindowById(k.slice(4));
}
window.addEventListener('os-action', (e: any) => onOsAction(String(e.detail || '')));

/* ============ 桌宠联动 ============ */
window.addEventListener('game-event', (e: any) => petEvent(String(e.detail || '')));
window.addEventListener('pet-interact', () => {
  SFX.purr();
  if (G && G.san < 100 && G.screen === 'game') G.san = clamp(G.san + 2, 0, 100);
});

/* ============ 启动 ============ */
export function boot() {
  setupCanvas('cv-sky');
  setupCanvas('cv-chart');
  setupCanvas('cv-girl');
  setupCanvas('cv-spark');
  setupCanvas('cv-curve');
  setupCanvas('cv-cat-night');
  const fxCv = document.getElementById('cv-fx') as HTMLCanvasElement;
  if (fxCv) { fxCv.width = fxCv.clientWidth; fxCv.height = fxCv.clientHeight; }

  newGame();
  G.screen = 'title';
  show('title');
  try {
    const w = localStorage.getItem('nl-wall');
    if (w === 'bing') {
      let idx = 0;
      try { idx = Number(localStorage.getItem('nl-bing-idx') || 0) || 0; } catch (e) { }
      setBingWall(idx);
    } else if (w) WALL.theme = w;
  } catch (e) { }
  refreshBing((n) => {
    // 拉到最新每日图后,若当前正在用 Bing 壁纸,换到最新一版
    if (n > 0 && WALL.theme === 'bing') setBingWall(Number(localStorage.getItem('nl-bing-idx') || 0) || 0);
  });
  initDesktop();
  initPet();
  initTicket();
  initModeSelect();
  initMobileShell();
  renderIcons();
  bindInputs();
  applySound(false);

  // 继续按钮
  if (peekSave()) {
    const b = $('#btn-continue') as HTMLElement;
    if (b) b.style.display = '';
  }

  requestAnimationFrame((t) => { last = t; frame(t); });

  // 测试桥
  (window as any).__OHMYGAME_PLAYTEST__ = {
    snapshot: () => G ? {
      screen: G.screen, day: G.day, minute: G.minute, price: G.price,
      equity: equity(), bal: G.acct.bal, san: G.san, rev: G.rev,
      pos: G.pos ? { dir: G.pos.dir, avg: G.pos.avg, q: G.pos.q } : null,
      lev: G.lev, brk: G.brk, over: G.over, awk: !!G.awk, eyes: G.eyes,
    } : null,
    reset: () => { newGame(); G.screen = 'game'; show('game'); openDay(0); closeModal(); },
    setSeed: (s: number) => { (window as any).__seed = s; newGame(s); G.screen = 'game'; show('game'); openDay(0); closeModal(); },
    step: (ms: number) => {
      const n = Math.floor(ms / (C.TICK * 1000));
      stepTicks(n);
    },
  };
}
