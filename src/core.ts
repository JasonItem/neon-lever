/* ============ 核心引擎:状态 / 市场 / 多订单交易 / 心智系统 ============
   交易模型(专业软件式):
   - 余额 bal = 可支配资金;每笔订单锁定保证金 margin,名义 = margin × lev
   - 每单独立爆仓价:亏损达保证金 80% 即爆(留 20% 缓冲,与原作一致)
   - 净值 equity = 余额 + Σ(订单保证金 + 浮动盈亏)
================================================================ */
import {
  C, NDAYS, LAST, dayName, paceAt, PACE_REWARD, DAY_MOODS, MOOD_ROTA, SCHED, XNEWS, MAG,
  actualOf, newsName, LINES, PRED, CHAT, WICK_CHAT, SWAN_NEWS, WARN_NEWS, BROKER, ACC, RAND_ACC, YOLO, DRAMA,
  $, clamp, lerp, rnd, rr, ri, pick, vr, gauss, yen, syen, wan, hhmm, setSeed,
} from './config';
import { splash, tape, toast, shake, fxSpeed, fxGlitch, fxCrack, fxFloat, fxCoins, subsShow, fxBreath, fxEyelid, fxAwaken, FX } from './fx';
import { SFX } from './audio';

/* --- UI 钩子 --- */
export const H = {
  say: (_t: string, _d?: number, _p?: number, _think?: boolean, _who?: string) => { },
  think: (_t: string, _d?: number) => { },
  react: (_m: string, _d?: number, _p?: number) => { },
  feedPost: (_id: string, _t: string) => { },
  sheetRefresh: () => { },
  openSheet: (_broke?: boolean) => { },
  closeSheet: () => { },
  lockAnnounce: (_t: string) => { },
  spreadFx: (_text: string) => { },
  msPlay: (_k: string) => { },
  finalize: (_kind: string) => { },
  uiLock: (_on: boolean) => { },
};
const say = (t: string, d = 2.5, p = 1, think = false, who = 'me') => H.say(t, d, p, think, who);
const think = (t: string, d = 2.8) => H.think(t, d);
const react = (m: string, d = 1.6, p = 2) => H.react(m, d, p);
const feedPost = (id: string, t: string) => H.feedPost(id, t);
const pickL = (k: string) => { const a = LINES[k]; return a ? pick(a) : ''; };
const ge = (detail: string) => window.dispatchEvent(new CustomEvent('game-event', { detail }));

/* ============ 状态 ============ */
export interface Order {
  id: number; dir: number; q: number; avg: number; lev: number; margin: number;
  liq: number; t0: number; eq0: number; minR: number; by: string; said: Record<string, number>;
}
export interface Candle { o: number; h: number; l: number; c: number; d: number; m: number; }

export let G: any = null;

export function newGame(seed?: number) {
  if (seed != null) setSeed(seed);
  G = {
    screen: 'title', day: 0, minute: 0, tid: 0, tick: 0,
    price: C.P0, mu: 0, muT: 0, vol: 1, bias: 0, spread: .003, spreadBoost: null, anchor: C.P0,
    candles: [] as Candle[], queue: [] as any[], evs: [] as any[], hid: [] as any[], feedQ: [] as any[],
    R: rollOutcomes(), xn: rollExtraNews(),
    acct: { bal: C.BAL0, credit: 0, cash: C.CASH0, ccOK: false, ccLeft: 0, ccDebt: 0 },
    items: [
      { id: 'guitar', name: '吉他', val: 45000, sold: false },
      { id: 'figure', name: '手办收藏', val: 28000, sold: false },
      { id: 'console', name: '游戏机', val: 22000, sold: false },
      { id: 'monitor', name: '副屏显示器', val: 15000, sold: false },
    ],
    orders: [] as Order[], orderSeq: 0,
    lev: 100, vip: false,
    san: 72, rev: 0, awk: null, brk: 0, eyes: false, eyesEq: 0, urge: null, nextUrge: 0, breathCD: 0, hubris: false, danger: 0,
    ahoge: 1, cuts: 0, lagT: 0, speed: 1, slowmo: 0, tension: 0, lastWarn: -9999, intervened: -9999, guru: false, catDue: 0,
    stats: {
      trades: 0, wins: 0, liq: 0, zero: 0, dep: 0, depSum: 0, maxWin: 0, maxLoss: 0, peakEq: C.BAL0,
      eyesSec: 0, sold: 0, awk: 0, brk: 0, urgeFail: 0, urgeOK: 0, catHits: 0, bestStreak: 0, fomo: 0,
      paceHits: 0, holds: 0, avgDown: 0, margin: 0, comebacks: 0,
    },
    curve: [] as number[], marks: [] as any[],
    dayStartEq: C.BAL0, dayDep: 0, dayLiq: 0, dayPnl: 0, lastDayPnl: 0,
    dm: DAY_MOODS[0], dmUsed: [] as string[], dstat: null, hist: [] as any[], streak: 0, ghost: null, ms: {} as any,
    morning: null, over: false, paused: false, sessionOver: false, endless: false,
    flags: {} as any, used: {} as any, chatT: 60, night: null, levBefore: 100,
    brkD: 0, brkFlash: 0, brkCD: 0, lockSay: 0, lockMid: 0, msSeen: {} as any, msQ: null,
  };
  let p = C.P0; const pre: Candle[] = [];
  for (let i = 0; i < 66; i++) {
    const o = p; let h = o, l = o;
    for (let j = 0; j < C.TPC; j++) {
      p *= 1 + gauss() * C.SIG * sessVol(i * 20) * 1.1 + .03 * C.SIG;
      h = Math.max(h, p); l = Math.min(l, p);
    }
    pre.push({ o, h: h + Math.abs(gauss()) * C.SIG * o * .4, l: l - Math.abs(gauss()) * C.SIG * o * .4, c: p, d: -1, m: i * 20 });
  }
  const k = C.P0 / p;
  for (const cc of pre) { cc.o *= k; cc.h *= k; cc.l *= k; cc.c *= k; }
  G.candles = pre;
  return G;
}

/* ============ 账户数学(多订单) ============ */
export const levCap = () => G.awk ? 5000 : (G.vip ? 3000 : 1000);
export const exitPx = (d: number) => d > 0 ? G.price - G.spread / 2 : G.price + G.spread / 2;
export const orderPnl = (o: Order) => o.q * (exitPx(o.dir) - o.avg) * o.dir;
export const upnl = () => G.orders.reduce((s: number, o: Order) => s + orderPnl(o), 0);
export const usedMargin = () => G.orders.reduce((s: number, o: Order) => s + o.margin, 0);
export const equity = () => G.acct.bal + G.acct.credit + usedMargin() + upnl();
export const margin = () => usedMargin();
export const effLev = () => { const E = equity(); return E > 0 ? usedMargin() > 0 ? G.orders.reduce((s: number, o: Order) => s + o.q * G.price, 0) / E : 0 : 0; };
export const itemsLeft = () => G.items.filter((i: any) => !i.sold);
export const resources = () => G.acct.cash + G.acct.ccLeft + itemsLeft().reduce((s: number, i: any) => s + i.val, 0);
export const liveOK = () => G && G.screen === 'game' && !G.over && !G.paused && !G.sessionOver;
export const canTrade = () => liveOK() && G.brk <= 0 && !G.eyes && G.lagT <= 0;
export const newsSoon = () => G.evs.some((e: any) => !e.done && e.stars >= 3 && e.min - G.minute <= 40 && e.min > G.minute);
/** 全仓强平价(兼容旧接口:取最危险一单) */
export function liqMid(): number | null {
  if (!G.orders.length) return null;
  return G.orders.reduce((worst: Order, o: Order) =>
    (worst && Math.abs(worst.liq - G.price) < Math.abs(o.liq - G.price)) ? worst : o).liq;
}

/* ============ 日设置 ============ */
export function dayBias(d: number) { return ([.02, .03, .03, .04, .05, .03, .04, .04, .05, .05][d] + rr(-.05, .05)) * C.SIG; }
export function rollDayMood(d: number) {
  const ids = MOOD_ROTA[d] || MOOD_ROTA[MOOD_ROTA.length - 1];
  const prev = G.dmUsed[G.dmUsed.length - 1];
  let id = ids[rnd() < .5 ? 0 : 1];
  if (id === prev) id = ids[0] === id ? ids[1] : ids[0];
  G.dmUsed.push(id);
  return DAY_MOODS.find(m => m.id === id) || DAY_MOODS[0];
}
export function startDay(d: number) {
  const g = G;
  g.day = d; g.minute = 0; g.tid = 0; g.muT = 0; g.sessionOver = false; g.anchor = g.price;
  const dm = g.dm = rollDayMood(d);
  g.bias = dm.id === 'trend'
    ? Math.abs(dayBias(d)) * dm.bias * (rnd() < .55 ? 1 : -1) + (rnd() < .5 ? 1 : -1) * .06 * C.SIG
    : dayBias(d) * dm.bias;
  if (!g.xn) g.xn = rollExtraNews();
  g.evs = dayNews(d).map((e: any) => ({ ...e, out: e.out || g.R[e.id], pre: false, done: false, warned: false }));
  const hid: any[] = [];
  const nw = Math.round(ri(2, 4) * dm.wick), wk = dm.wick > 2 ? 1.25 : 1;
  for (let i = 0; i < nw; i++) {
    const low = rnd() < .6;
    hid.push({ kind: 'wick', min: low ? (rnd() < .5 ? rr(1150, 1310) : rr(300, 420)) : rr(40, 1300), m: rr(.0006, .0017) * wk * (rnd() < .5 ? -1 : 1) });
  }
  if (rnd() < Math.min(.85, .28 * dm.flash)) hid.push({ kind: 'flash', min: rr(1140, 1290), m: rr(.006, .013) });
  if (rnd() < (.06 + d * .015) * dm.swan) hid.push({ kind: 'swan', min: rr(200, 1150), m: rr(.010, .019) });
  if (rnd() < .4) hid.push({ kind: 'cat', min: rr(60, 1250) });
  g.hid = hid.filter(h => !g.evs.some((e: any) => Math.abs(e.min - h.min) < 30)).sort((a, b) => a.min - b.min);
  g.dayStartEq = equity(); g.dayDep = 0; g.dayLiq = 0; g.dayPnl = 0;
  g.drama = DRAMA.filter(x => x[0] === d).map(x => ({ min: x[1], who: x[2], t: x[3] }))
    .concat([{ min: rr(240, 1100), who: 'harvest', t: pick(BROKER.promo) }])
    .sort((a, b) => a.min - b.min);
  g.dstat = {
    d, eq0: equity(), san0: g.san, sanMin: g.san, trades: 0, wins: 0, losses: 0, best: null, worst: null,
    liq: 0, dep: 0, eyes: 0, urgeOK: 0, urgeFail: 0, curve0: g.curve.length, peak: equity(), low: equity(),
    paceHit: false, fomo: 0, streakMax: 0, holds: 0, avgDown: 0, margin: 0, comebacks: 0, closed: false, log: [] as any[],
  };
}
export function closeDay() {
  const g = G, s = g.dstat;
  if (!s || s.closed) return null;
  s.closed = true;
  const E = equity(), pnl = E - g.dayStartEq - g.dayDep, pace = paceAt(g.day);
  const row = { d: g.day, pnl, eq: E, liq: g.dayLiq, trades: s.trades, pace, hit: E >= pace, dm: g.dm.name };
  g.hist[g.day] = row; g.lastDayPnl = pnl;
  return row;
}

/* ============ 新闻 ============ */
export function rollOutcomes() {
  const R: any = {};
  for (const day of SCHED) for (const e of day) {
    const follow = rnd() < Math.min(.88, e.p + .1), dir = follow ? e.exp : -e.exp;
    const [a, b] = MAG[e.stars];
    R[e.id] = { dir, follow, m: rr(a, b), rev: rnd() < (e.stars >= 4 ? .36 : .18), act: actualOf(e.type, dir) };
  }
  return R;
}
export function rollExtraNews() {
  const X: any[][] = [];
  for (let d = 0; d < SCHED.length; d++) {
    const taken = SCHED[d].map(e => e.min), out: any[] = [], n = ri(2, 3), pool = XNEWS.slice();
    for (let k = 0; k < n && pool.length; k++) {
      const t = pool.splice(Math.floor(rnd() * pool.length), 1)[0];
      let min = 0;
      for (let tries = 0; tries < 30; tries++) {
        const m = Math.round(rr(60, 1290) / 5) * 5;
        if (taken.every(x => Math.abs(x - m) >= 90)) { min = m; break; }
      }
      if (!min) continue;
      taken.push(min);
      const p = .8, follow = rnd() < p, dir = follow ? t.exp : -t.exp, [a, b] = MAG[t.stars];
      out.push({ ...t, id: `x${d}_${t.type}`, min, p, out: { dir, follow, m: rr(a, b), rev: rnd() < .12, act: dir > 0 ? t.up : t.dn } });
    }
    X.push(out);
  }
  return X;
}
export function dayNews(d: number) { return SCHED[d].concat((G && G.xn && G.xn[d]) || []).sort((a, b) => a.min - b.min); }

/* ============ 市场 ============ */
export function sessVol(m: number) {
  const h = ((420 + m) / 60) % 24;
  if (h >= 7 && h < 9) return .75;
  if (h >= 9 && h < 15) return .85;
  if (h >= 15 && h < 21) return 1.15;
  if (h >= 21 || h < 2) return 1.35;
  return .65;
}
export function pushSeq(seq: number[], wick?: number) {
  const q = G.queue;
  for (let i = 0; i < seq.length; i++) { if (!q[i]) q[i] = { r: 0, w: 0 }; q[i].r += seq[i]; }
  if (wick) { if (!q[0]) q[0] = { r: 0, w: 0 }; q[0].w = (seq[0] || 0) + wick; }
}
export function tick() {
  const g = G;
  g.tick++; g.tid++; g.minute = g.tid * C.MPT;
  sched(); hidden(); intervention(); feedTick();
  if (--g.muT <= 0) { g.mu = gauss() * .075 * C.SIG; g.muT = ri(40, 170); }
  g.vol += (1 - g.vol) * .015 + gauss() * .025; g.vol = clamp(g.vol, .55, 3.2);
  const pre = g.evs.some((e: any) => !e.done && e.stars >= 3 && e.min - g.minute <= 60 && e.min > g.minute);
  let sv = sessVol(g.minute) * g.vol * (pre ? .55 : 1) * (g.queue.length ? 1 : g.dm.vol);
  let drift = g.mu + g.bias;
  if (g.awk) { sv *= .6; drift = g.awk.dir * .42 * C.SIG; }
  let r = drift + gauss() * C.SIG * sv, wick = 0;
  if (g.dm.rev && !g.awk) r -= g.dm.rev * (g.price - g.anchor) / g.price;
  const q = g.queue.shift();
  if (q) { r += q.r; wick = q.w || 0; }
  const p0 = g.price, p1 = p0 * (1 + r);
  g.price = p1; g.anchor += (p1 - g.anchor) * .02;
  let hi = Math.max(p0, p1), lo = Math.min(p0, p1);
  const jit = C.SIG * sv * p0 * .5;
  hi += Math.abs(gauss()) * jit; lo -= Math.abs(gauss()) * jit;
  if (wick > 0) hi = Math.max(hi, p0 * (1 + wick));
  else if (wick < 0) lo = Math.min(lo, p0 * (1 + wick));
  spreadUpd();
  candleUpd(p0, p1, hi, lo);
  if (g.catDue && g.tick >= g.catDue) { g.catDue = 0; catAct(); }
  checkOrdersLiq(lo, hi);
  ghostTick();
  emoTick();
  const E = equity(), s = g.dstat;
  if (E > g.stats.peakEq) g.stats.peakEq = E;
  if (s) {
    if (E > s.peak) s.peak = E;
    if (E < s.low) s.low = E;
    if (g.san < s.sanMin) s.sanMin = g.san;
    if (g.eyes) s.eyes += C.TICK;
  }
  milestones(E);
  if (!g.vip && E >= 2e6) unlockVip();
  if (g.awk && --g.awk.left <= 0) endAwaken();
  if (g.minute >= C.DAY && !g.sessionOver) endSessionRef();
}
export let endSessionRef: () => void = () => { };
export function setEndSession(fn: () => void) { endSessionRef = fn; }

const MS_MARKS: [number, string][] = [[5e5, 'ms50'], [1e6, 'ms100'], [3e6, 'ms300'], [1e7, 'ms1000'], [5e7, 'ms5000']];
export function milestones(E: number) {
  const g = G;
  let hit: string | null = null;
  for (const [v, key] of MS_MARKS) if (!g.msSeen[key] && E >= v) hit = key;
  if (hit) {
    for (const [v, key] of MS_MARKS) { if (E >= v) g.msSeen[key] = 1; if (key === hit) break; }
    g.msQ = hit;
  }
  if (g.msQ && g.brk <= 0 && !g.over && !g.sessionOver) { const k = g.msQ; g.msQ = null; H.msPlay(k); }
  const s = g.dstat;
  if (s && !s.paceHit && E >= paceAt(g.day)) {
    s.paceHit = true; g.stats.paceHits++;
    toast('今日目标达成!守住它有奖励', '进度');
    say(pickL('pace'), 2, 1); SFX.ready();
  }
}
export function candleUpd(p0: number, p1: number, hi: number, lo: number) {
  const g = G;
  if ((g.tid - 1) % C.TPC === 0 || !g.candles.length) {
    g.candles.push({ o: p0, h: Math.max(p0, hi), l: Math.min(p0, lo), c: p1, d: g.day, m: g.minute - C.MPT });
    g.curve.push(Math.max(1, equity()));
  } else {
    const k = g.candles[g.candles.length - 1];
    if (hi > k.h) k.h = hi; if (lo < k.l) k.l = lo; k.c = p1;
  }
}
export function spreadUpd() {
  const g = G, h = ((420 + g.minute) / 60) % 24;
  let s = (h >= 4 && h < 7) ? .009 : .003;
  for (const e of g.evs) if (!e.done && e.stars >= 3) {
    const dt = e.min - g.minute;
    if (dt <= 5 && dt > 0) s = Math.max(s, .012 + .006 * e.stars);
  }
  if (g.spreadBoost && g.tick < g.spreadBoost.until) s = Math.max(s, g.spreadBoost.s);
  g.spread = s;
}
export function sched() {
  const g = G;
  for (const e of g.evs) {
    if (e.done) continue;
    const dt = e.min - g.minute;
    if (!e.pre && dt <= 120) {
      e.pre = true; preEvent(e);
      if (e.stars >= 2) feedPost('news', `【预告】${hhmm(e.min)} ${newsName(e)} ${'★'.repeat(e.stars)}`);
    }
    if (!e.warned && dt <= 40) {
      e.warned = true;
      if (g.speed > 1) { g.speed = 1; toast('大新闻要来了,恢复正常速度'); }
      if (e.stars >= 3) { say(pickL('newsPre').replace('{ev}', e.plain), 2.4); react('nervous', 1.6, 1); }
    }
    if (dt <= 0) { e.done = true; release(e); }
  }
}
export function preEvent(e: any) {
  feedPost('news', `【大新闻预告】${hhmm(e.min)} ${newsName(e)} ${'★'.repeat(e.stars)}`);
  if (e.stars < 3) return;
  const o = e.out, ids = ['vet', 'inv', 'bull'].concat(G.guru ? ['guru'] : []);
  for (const id of ids) {
    const d = id === 'bull' ? 1 : (rnd() < (ACC[id] as any).acc ? o.dir : -o.dir);
    queueFeed(id, pick(PRED[d > 0 ? 'up' : 'down']).replace('{ev}', e.plain), ri(2, 16));
  }
}
export function release(e: any) {
  const g = G, o = e.out, m = o.m * (g.dm.news || 1), d = o.dir;
  if (e.kind === 'fix') {
    pushSeq(Array.from({ length: 12 }, () => d * m / 12));
    feedPost('news', `【${newsName(e)}】${o.act}${o.follow ? '' : ' · 预期落空'}`);
    return;
  }
  const seq = [.42, .22, .12, .08].map(k2 => k2 * m * d);
  for (let i = 0; i < 16; i++) seq.push(.01 * m * d);
  if (o.rev) {
    const delay = ri(6, 14);
    for (let i = 0; i < 14; i++) { const j = 4 + delay + i; seq[j] = (seq[j] || 0) - .075 * m * d; }
  }
  for (let i = 0; i < seq.length; i++) if (seq[i] == null) seq[i] = 0;
  pushSeq(seq, d * m * rr(.35, .7));
  g.vol = Math.min(3.2, g.vol + .8 + e.stars * .2);
  g.mu = d * .12 * C.SIG; g.muT = 40;
  g.spreadBoost = { until: g.tick + 6, s: .003 * (3 + e.stars) };
  feedPost('news', `【${newsName(e)}】${e.f ? '公布 ' + o.act + '(预期 ' + e.f + ')' : o.act} → 美元${d > 0 ? '大涨 ▲' : '大跌 ▼'}${o.follow ? '' : ' · 预期落空!'}`);
  if (!o.follow) {
    queueFeed('rand', pick(['预期落空了??括号里不是这么写的', '分析师出来挨打', '反着走了,群主人呢', '说好的利好呢']), ri(4, 12));
  }
  if (e.stars >= 3) {
    splash(d > 0 ? '暴涨' : '暴跌', `${e.plain} ${o.follow ? (d > 0 ? '轰——!' : '咚——!') : '预期落空!'}`, d > 0 ? 'up' : 'down');
    fxSpeed(.9); shake(e.stars * 2.2); SFX.news(); fxGlitch(e.stars >= 4 ? .5 : .25);
    const n = g.orders.length;
    say(pickL(!o.follow ? 'newsMiss' : !n ? 'newsHit' : g.orders.some((x: Order) => x.dir === d) ? 'newsGood' : 'newsBad'), 2, 2);
    if (!n) react('shock', 1.1, 2);
    else if (g.orders.some((x: Order) => x.dir === d)) react(e.stars >= 4 ? 'greedy' : 'happy', 1.6, 3);
    else react('shock', 1.6, 3);
    if (e.stars >= 4) g.slowmo = 1.5;
  }
  if (e.stars >= 4 && rnd() < .3) lag(rr(1.2, 2.4));
  queueFeed('yolo', vr() < .5 ? pick(YOLO.win) : pick(YOLO.lose), ri(8, 20));
  if (o.rev) queueFeed('rand', '等等,怎么又拉回来了??', ri(16, 26));
}
export function hidden() {
  const g = G;
  while (g.hid.length && g.hid[0].min <= g.minute) {
    const h = g.hid.shift();
    if (h.kind === 'wick') {
      pushSeq([0], h.m);
      if (Math.abs(h.m) > .0011) queueFeed(vr() < .5 ? 'yolo' : 'rand', pick(WICK_CHAT), ri(3, 9));
    }
    else if (h.kind === 'flash') flashCrash(h.m);
    else if (h.kind === 'swan') swan(h.m);
    else if (h.kind === 'cat') catEvent();
  }
}
export function flashCrash(m: number) {
  const seq = [-.5 * m, -.32 * m, -.18 * m];
  for (let i = 0; i < 9; i++) seq.push(.075 * m);
  pushSeq(seq, -.62 * m);
  G.spreadBoost = { until: G.tick + 5, s: .04 }; G.vol = 2.4;
  feedPost('news', '【快讯】凌晨没人接盘,美元一秒暴跌!');
  splash('闪崩', '唰——!', 'down'); fxSpeed(.8); shake(10); fxGlitch(.6); SFX.crash();
  say(pickL('flash'), 2); react('shock', 1.6, 3);
}
export function swan(m: number) {
  const seq: number[] = [];
  for (let i = 0; i < 10; i++) seq.push(-m / 10);
  for (let i = 0; i < 12; i++) seq.push(m * .02);
  pushSeq(seq, -m * .15);
  G.vol = 2.8;
  feedPost('news', pick(SWAN_NEWS));
  splash('黑天鹅', '轰隆隆——', 'down'); fxSpeed(1); shake(12); fxGlitch(.8); SFX.crash();
  say(pickL('flash'), 2); react('shock', 1.8, 3);
}
export function intervention() {
  const g = G, p = g.price;
  if (g.tick - g.intervened < 400) return;
  if (p > 157.85 && g.tick - g.lastWarn > 110 && rnd() < .025) {
    g.lastWarn = g.tick; g.tension++;
    feedPost('news', pick(WARN_NEWS));
    pushSeq([-.0004, -.0002]);
    if (g.tension === 1) { say('官方在警告了……会不会真的出手?', 2.5); react('nervous', 1.6, 1); }
  }
  if (p > 158.3) {
    const hz = (p - 158.3) * .004 + g.tension * .0009 + (p > 159.6 ? .02 : 0);
    if (rnd() < hz) intervene();
  }
}
export function intervene() {
  const g = G;
  g.intervened = g.tick; g.tension = 0;
  const T = rr(.022, .034);
  const seq = [-.24, -.16, -.1, -.08, -.06, -.05, -.05, -.04, -.04, -.03, -.03, -.03, -.03, -.03].map(k => k * T);
  for (let i = 0; i < 20; i++) seq.push(T * .012);
  pushSeq(seq, -T * .34);
  g.spreadBoost = { until: g.tick + 8, s: .05 }; g.vol = 2.6;
  feedPost('news', '【突发】市场调节!美元断崖式下跌!');
  splash('市场调节', '美元断崖式回落', 'down'); tape('市场调节 · MARKET INTERVENTION · 市场调节');
  fxSpeed(1.2); shake(16); fxGlitch(1); SFX.crash();
  if (rnd() < .4) lag(rr(1.4, 2.6));
  say(pickL('intervene'), 2.5);
  react(g.orders.some((x: Order) => x.dir < 0) ? 'greedy' : 'shock', 2, 3);
}
export function catEvent() {
  if (G.brk > 0) { G.hid.push({ kind: 'cat', min: G.minute + 60 }); return; }
  SFX.cat();
  say(pickL('cat'), 2); react('shock', 1.2, 2);
  G.catDue = G.tick + 10;
}
export function catAct() {
  const g = G;
  if (!liveOK() || g.brk > 0) return;
  g.stats.catHits++;
  if (g.orders.length && rnd() < .6) {
    const o = g.orders[Math.floor(rnd() * g.orders.length)];
    closeOrder(o.id, 'cat');
    say(pickL('catClose'), 2.6);
  } else {
    const margin = Math.min(g.acct.bal, 30000);
    if (margin >= 1000) {
      placeOrder(rnd() < .5 ? 1 : -1, margin, 100, 'cat');
      say(pickL('catOpen'), 2.6);
    }
  }
  react('panic', 1.2, 2);
  feedPost('me', '臭臭刚刚帮我下了一单。');
}
export function lag(sec: number) {
  G.lagT = sec;
  queueFeed('harvest', pick(BROKER.lag), 1);
  toast('服务器繁忙……按不动!', '网络');
}
export function unlockVip() {
  const g = G; g.vip = true;
  feedPost('harvest', pick(BROKER.vip));
  toast('解锁 3000 倍(VIP)');
  say(pickL('vip'), 2.4); react('greedy', 2.2, 2);
}

/* ============ 交易:多订单模型 ============ */
/** 下一单:投入保证金 margin,杠杆 lev;返回订单或 null */
export function placeOrder(dir: number, marginAmt: number, lev: number, by = 'me'): Order | null {
  const g = G;
  const m = Math.min(marginAmt, g.acct.bal);
  if (m < 100) {
    if (by === 'me') { toast('可用余额不足,先入金吧'); SFX.err(); H.openSheet(); }
    return null;
  }
  const cap = levCap();
  const useLev = clamp(lev, 1, cap);
  const avg = dir > 0 ? g.price + g.spread / 2 : g.price - g.spread / 2;
  const q = m * useLev / avg;
  // 爆仓价:亏损达保证金 80% 触发(留 20% 缓冲)
  const liq = dir > 0 ? avg * (1 - .8 / useLev) : avg * (1 + .8 / useLev);
  const o: Order = {
    id: ++g.orderSeq, dir, q, avg, lev: useLev, margin: m, liq,
    t0: g.tick, eq0: equity(), minR: 0, by, said: {},
  };
  g.acct.bal -= m;
  g.orders.push(o);
  g.stats.trades++;
  if (g.dstat) g.dstat.trades++;
  SFX.open(dir);
  const label = by === 'cat' ? '友军误伤' : by === 'urge' ? '失控' : '出击';
  toast(`${dir > 0 ? '做多 ▲' : '做空 ▼'} ${wan(m * useLev)} · ×${useLev}`, label);
  if (by === 'me') {
    say(pickL(dir > 0 ? 'openLong' : 'openShort'), 2);
    react(useLev >= 3000 ? 'greedy' : 'determined', 1.1, 1);
    if (useLev >= cap && !g.flags.maxWarn) { g.flags.maxWarn = 1; toast(`杠杆拉满 ×${useLev}`, '警告'); }
  }
  g.hubris = false;
  return o;
}
/** 兼容旧接口(UI 下单按钮) */
export function order(dir: number, opt: { margin?: number; lev?: number; by?: string } = {}) {
  if (opt.by ? !liveOK() : !canTrade()) {
    if (G && G.lagT > 0) { toast('服务器繁忙……按不动!'); SFX.err(); react('panic', 1, 1); }
    return false;
  }
  const E = equity();
  if (E < C.MINEQ) { toast('账户不到 ¥1,000,先入金吧'); H.openSheet(); SFX.err(); return false; }
  const m = opt.margin != null ? opt.margin : Math.min(G.acct.bal, Math.max(1000, G.acct.bal * .25));
  return !!placeOrder(dir, m, opt.lev || G.lev, opt.by || 'me');
}
/** 平仓某一单 */
export function closeOrder(id: number, reason = 'me') {
  const g = G;
  const idx = g.orders.findIndex((o: Order) => o.id === id);
  if (idx < 0) return;
  const o = g.orders[idx];
  g.orders.splice(idx, 1);
  const pnl = orderPnl(o);
  g.acct.bal += o.margin + pnl;
  g.dayPnl += pnl;
  if (g.eyes) setEyes(false, true);
  const ratio = pnl / Math.max(1, o.margin), s = g.dstat, live = reason !== 'night';
  if (pnl >= 0) {
    g.stats.wins++; g.stats.maxWin = Math.max(g.stats.maxWin, pnl);
    g.san = clamp(g.san + Math.min(22, 4 + ratio * 6), 0, 100);
  } else {
    g.stats.maxLoss = Math.min(g.stats.maxLoss, pnl);
    g.san = clamp(g.san - Math.min(26, 3 + (-ratio) * 30), 0, 100);
    if (ratio < -.3) addRev(18);
  }
  if (s) {
    if (pnl >= 0) s.wins++; else s.losses++;
    if (s.best == null || pnl > s.best) s.best = pnl;
    if (s.worst == null || pnl < s.worst) s.worst = pnl;
    s.log.push({ m: g.minute, dir: o.dir, lev: o.lev, pnl, k: reason });
  }
  const comeback = live && pnl > 0 && o.minR < -.5;
  if (pnl >= 0) {
    SFX.win(ratio);
    if (ratio > 1) {
      fxCoins(Math.min(60, 10 + ratio * 6));
      if (!comeback) splash('爆赚', syen(pnl), 'up mini');
    }
  }
  if (comeback) {
    g.stats.comebacks++;
    if (s) s.comebacks++;
    splash('大逆转', '起死回生', 'up');
    subsShow('在深坑里扛到最后,居然翻回来了。', 3.2);
    setTimeout(() => { if (G === g && !g.over && G.screen === 'game') think('刚才那一刻,我好像理解了什么叫“扛单的浪漫”。'); }, 3600);
  } else SFX.lose();
  if (live) fxFloat(syen(pnl), pnl >= 0 ? '#FF4B5C' : '#12C08A', '#player-widget');
  streakAfter(pnl, live);
  const mine = reason === 'me' || reason === 'auto';
  if (mine && !comeback) say(pickL(pnl >= 0 ? (ratio > 1.5 ? 'profitBig' : 'winClose') : 'lossClose'), 2.2);
  if (live) react(pnl >= 0 ? (ratio > 1.5 ? 'greedy' : 'happy') : (ratio < -.5 ? 'despair' : 'teary'), 1.9, 2);
  if (pnl >= o.margin * 3 && reason === 'me') {
    g.hubris = true;
    setTimeout(() => { if (G === g) { say('这市场,也不过如此嘛。', 2.4); react('smug', 2, 2); } }, 1600);
  }
  if (pnl >= 0 && ratio > 2) queueFeed('me', `刚刚落袋 ${syen(pnl)},我是天才吗`, 3);
  if (reason === 'me' || reason === 'auto') {
    g.ghost = { dir: o.dir, q: o.q, avg: o.avg, eq0: o.margin, pnl, liq: o.liq, until: g.tick + 60 };
  }
  checkWin(); checkBust(false);
}
/** 兼容旧接口 */
export const checkLiq = (lo: number, hi: number) => checkOrdersLiq(lo, hi);
/** 平掉全部订单(觉醒结束/睡觉) */
export function closeAll(reason = 'me') {
  const ids = G.orders.map((o: Order) => o.id);
  for (const id of ids) closeOrder(id, reason);
}
/** 兼容旧接口:closePos = 全平 */
export const closePos = (reason = 'me') => closeAll(reason);

export function streakAfter(pnl: number, live: boolean) {
  const g = G;
  if (pnl > 0) {
    g.streak++;
    g.stats.bestStreak = Math.max(g.stats.bestStreak, g.streak);
    if (g.dstat) g.dstat.streakMax = Math.max(g.dstat.streakMax, g.streak);
    if (g.streak >= 2 && live) {
      const n = g.streak;
      g.san = clamp(g.san + Math.min(10, n * 2), 0, 100);
      splash(n + '连胜', `理智 +${Math.min(10, n * 2)}`, 'up mini');
      SFX.streak(n);
    }
  } else if (pnl < 0) {
    if (g.streak >= 2 && live) toast(`${g.streak}连胜中断`);
    g.streak = 0;
  }
}
export function ghostTick() {
  const g = G, gh = g.ghost; if (!gh) return;
  if (g.tick > gh.until || g.orders.length) { g.ghost = null; return; }
  if (gh.dir > 0 ? g.price <= gh.liq : g.price >= gh.liq) {
    g.ghost = null;
    if (gh.pnl > -gh.eq0 * .9) {
      toast('幸好跑了:那一单要是还拿着,已经被强平了');
      say(pickL('relief'), 2.4, 2);
      g.san = clamp(g.san + 4, 0, 100); react('happy', 1.6, 2);
    }
    return;
  }
  const v = gh.q * (exitPx(gh.dir) - gh.avg) * gh.dir, missed = v - gh.pnl;
  if (missed > Math.max(gh.eq0 * .8, 30000)) {
    g.ghost = null; g.stats.fomo++;
    if (g.dstat) g.dstat.fomo++;
    g.san = clamp(g.san - 6, 0, 100);
    toast(`卖飞了:要是没平仓,现在是 ${syen(v)}`);
    say(pickL('fomo').replace('{v}', syen(v)), 2.8, 2);
    react('teary', 2.2, 3); SFX.sting();
    queueFeed('me', `刚平仓的单子又动了 ${yen(Math.abs(missed))}……`, 3);
  }
}

/** 每单独立爆仓检查 */
export function checkOrdersLiq(lo: number, hi: number) {
  const g = G;
  const list = [...g.orders];
  for (const o of list) {
    const hit = o.dir > 0 ? lo <= o.liq : hi >= o.liq;
    if (hit) liquidateOrder(o);
  }
}
export function liquidateOrder(o: Order) {
  const g = G;
  const idx = g.orders.indexOf(o);
  if (idx < 0) return;
  g.orders.splice(idx, 1);
  g.dayPnl -= o.margin;
  g.stats.liq++; g.dayLiq++; g.cuts++;
  if (g.acct.bal + usedMargin() <= 0) g.stats.zero++;
  g.stats.maxLoss = Math.min(g.stats.maxLoss, -o.margin);
  const s = g.dstat;
  if (s) {
    s.liq++; s.losses++;
    if (s.worst == null || -o.margin < s.worst) s.worst = -o.margin;
    s.log.push({ m: g.minute, dir: o.dir, lev: o.lev, pnl: -o.margin, k: 'liq' });
  }
  g.san = clamp(g.san - 18, 0, 100); addRev(24);
  g.ahoge = .12;
  g.marks.push({ i: g.curve.length - 1, k: 'liq' });
  if (g.eyes) setEyes(false, true);
  if (g.urge) clearUrge();
  if (g.speed > 1) g.speed = 1;
  streakAfter(-1, true);
  splash('爆仓', `订单#${o.id} 强制平仓`, 'liq');
  tape('强制平仓 · FORCED LIQUIDATION · 强制平仓');
  fxCrack(); shake(18); fxGlitch(1); SFX.liq();
  fxFloat(syen(-o.margin), '#12C08A', '#player-widget');
  react('shock', 2.3, 5);
  ge('liq');
  say(pickL('liq'), 3, 3);
  queueFeed('harvest', pick(BROKER.liq), ri(6, 14));
  if (!g.flags['liqFeed' + g.day]) {
    g.flags['liqFeed' + g.day] = 1;
    queueFeed('yolo', pick(['欢迎加入爆仓俱乐部!', '兄弟,我懂你', '爆仓的人,心是相通的']), ri(16, 26));
    queueFeed('acct', '已记账。', ri(30, 40));
  }
  checkBust(true);
}
export function checkWin() {
  const g = G;
  if (!g.over && !g.orders.length && g.acct.bal >= C.GOAL) { g.over = true; winSeq(); }
}
export function checkBust(fromLiq: boolean) {
  const g = G;
  if (g.over || g.orders.length || equity() >= C.MINEQ) return;
  if (resources() >= C.MINEQ) {
    if (fromLiq) setTimeout(() => {
      if (G === g && !G.orders.length && !G.over && equity() < C.MINEQ && G.screen === 'game') {
        say(pickL('broke'), 2.5);
        if (G.brk <= 0) H.openSheet(true);
      }
    }, 1700);
    return;
  }
  g.over = true;
  subsShow('一切都结清了。市场没有留给她任何东西。');
  react('despair', 3, 6);
  setTimeout(() => { if (G === g) H.finalize('bust'); }, 2400);
}
function winSeq() {
  const g = G;
  splash('亿元户', '一亿达成', 'win');
  tape('一亿 · 100,000,000 · 一亿');
  fxCoins(70); fxGlitch(1.2); SFX.win(5); shake(10);
  react('greedy', 9, 9); ge('win');
  subsShow('一亿。屏幕上安静地躺着九位数。');
  setTimeout(() => { if (G === g) H.finalize('win'); }, 2800);
}

export function deposit(amount: number, src: string) {
  const g = G, a = g.acct;
  if (!g || g.over) return;
  let amt = 0;
  if (src === 'cc') {
    if (!a.ccOK) return;
    amt = Math.min(amount, a.ccLeft);
    if (amt <= 0) { toast('信用卡额度用完了'); return; }
    a.ccLeft -= amt; a.ccDebt += amt;
  } else {
    amt = Math.min(amount, a.cash);
    if (amt <= 0) { toast('生活费已经空了'); SFX.err(); return; }
    a.cash -= amt;
  }
  const rescue = !!(g.orders.length && upnl() < 0);
  a.bal += amt;
  g.stats.dep++; g.stats.depSum += amt; g.dayDep += amt;
  if (g.dstat) g.dstat.dep += amt;
  if (rescue) { g.stats.margin++; if (g.dstat) g.dstat.margin++; }
  g.san = clamp(g.san - (src === 'cc' ? 14 : 6), 0, 100);
  addRev(src === 'cc' ? 12 : 7);
  g.marks.push({ i: g.curve.length - 1, k: 'dep' });
  SFX.coin();
  toast(`入金 ${yen(amt)}${g.orders.length ? ' · 可用余额已补充' : ''}`, '补给');
  say(pickL(src === 'cc' ? 'cc' : 'deposit'), 2.2);
  react(src === 'cc' ? 'teary' : 'nervous', 1.5, 2);
  H.sheetRefresh();
}
export function sellItem(id: string) {
  const g = G, it = g.items.find((x: any) => x.id === id);
  if (!it || it.sold || g.over) return;
  it.sold = true; g.acct.bal += it.val;
  g.stats.sold++; g.stats.depSum += it.val; g.dayDep += it.val;
  if (g.dstat) g.dstat.dep += it.val;
  g.san = clamp(g.san - 10, 0, 100); addRev(10);
  g.marks.push({ i: g.curve.length - 1, k: 'dep' });
  SFX.coin();
  toast(`卖掉${it.name} +${yen(it.val)}`, '补给');
  say('再见了。等我赚到一亿,把你赎回来。', 3, 2);
  react('crying', 2.2, 3);
  H.sheetRefresh();
}
export function withdraw(amount: number) {
  const g = G;
  if (g.orders.length) { toast('有持仓时不能出金'); return; }
  const a = g.acct, amt = Math.min(amount, a.bal);
  if (amt <= 0) return;
  a.bal -= amt; a.cash += amt; g.dayDep -= amt;
  toast(`出金 ${yen(amt)} 到生活费`, '撤退');
  react('calm', 1.2, 1);
  H.sheetRefresh();
}

/* ============ 心智系统 ============ */
export function addRev(v: number) {
  const g = G, was = g.rev;
  g.rev = clamp(g.rev + v, 0, 100);
  if (was < 100 && g.rev >= 100 && !g.awk) {
    toast('觉醒槽满了!');
    say(pickL('revFull'), 2.5, 2); SFX.ready(); react('determined', 2, 2);
  }
}
export function emoTick() {
  const g = G;
  let d = 0, danger = 0;
  for (const o of g.orders) {
    const pnl = orderPnl(o);
    // 单笔危险度:亏损占保证金比例(0 安全 → 1 爆仓)
    const od = clamp(-pnl / (o.margin * .8), 0, 1);
    danger = Math.max(danger, od);
    if (pnl < 0) d -= .5 * od * od + .06 * (-pnl / Math.max(1, o.margin));
    else d += .04 * clamp(pnl / Math.max(1, o.margin), 0, 2);
    const r = pnl / Math.max(1, o.margin);
    if (r < o.minR) o.minR = r;
    if (!o.said.l1 && r < -.25) { o.said.l1 = 1; say(pickL('lossSmall'), 2); }
    if (!o.said.l2 && r < -.55) { o.said.l2 = 1; say(pickL('lossBig'), 2.2); }
    if (!o.said.dz && od > .6) {
      o.said.dz = 1; say(pickL('danger'), 2.2, 2);
      queueFeed('harvest', pick(BROKER.danger), 2);
    }
    if (!o.said.w1 && r > .4) { o.said.w1 = 1; say('浮盈了……落袋吗?落袋吗?', 2); }
    if (!o.said.w2 && r > 2.5) { o.said.w2 = 1; say(pickL('profitBig'), 2.2); }
    if (!o.said.goal && equity() >= C.GOAL) {
      o.said.goal = 1;
      say('一亿……就在眼前……快平仓!!', 3, 3); react('greedy', 3, 3);
    }
  }
  if (!g.orders.length) d += .015;
  if (g.eyes) { d = Math.max(d, 0) + .5; g.stats.eyesSec += C.TICK; }
  if (g.awk) d = Math.max(d, 0);
  g.danger = danger;
  const sd = g.dstat;
  if (sd) {
    if (!sd.low30 && g.san < 30) { sd.low30 = 1; say(pickL('lowSan'), 2.2); }
    else if (!sd.low15 && g.san < 15) { sd.low15 = 1; say(pickL('lowSan'), 2.2, 2); }
  }
  const canBreak = g.brk <= 0 && !g.awk && g.brkCD <= 0 && !g.sessionOver;
  if (g.san <= .05 && canBreak) { breakdown(); return; }
  g.san = clamp(g.san + d, 0, 100);
  if (g.san <= 0 && canBreak) breakdown();
  else if (g.san < 1 && g.brkCD > 0) g.san = 1;
}
const BRK = { flash: .95, day1: 6.5, base: 9.5, cd: 25 };
export function breakdown() {
  const g = G, d = g.day === 0 ? BRK.day1 : BRK.base;
  g.brk = d; g.brkD = d; g.brkFlash = BRK.flash; g.lockSay = 0; g.lockMid = 0;
  g.stats.brk++; addRev(30);
  if (g.eyes) setEyes(false, true);
  if (g.urge) clearUrge();
  if (g.speed > 1) g.speed = 1;
  H.closeSheet();
  $('#breakdown') && ($('#breakdown') as HTMLElement).classList.remove('hidden');
  SFX.wail(); shake(12); fxGlitch(1); react('crying', BRK.flash, 9);
  ge('brk');
  H.lockAnnounce('精神崩溃:暂时无法操作');
}
export function breakdownUpdate(dt: number) {
  const g = G;
  if (g.brkFlash > 0) {
    g.brkFlash -= dt;
    if (g.brkFlash <= 0) { $('#breakdown') && ($('#breakdown') as HTMLElement).classList.add('hidden'); react('broken', 1.2, 4); }
  }
  g.brk -= dt;
  if (g.lockSay > 0) g.lockSay -= dt;
  const p = 1 - g.brk / Math.max(.01, g.brkD);
  if (g.lockMid === 0 && p > .38) { g.lockMid = 1; say(pickL('lockMid'), 2.2, 1); }
  else if (g.lockMid === 1 && p > .72 && g.brkD > 7) { g.lockMid = 2; say(pickL('lockMid'), 2.2, 1); }
  if (g.brk <= 0) endBreakdown();
}
export function endBreakdown(quiet?: boolean) {
  const g = G;
  g.brk = 0; g.brkFlash = 0; g.brkCD = BRK.cd;
  $('#breakdown') && ($('#breakdown') as HTMLElement).classList.add('hidden');
  if (quiet) return;
  g.san = Math.max(g.san, 30);
  say(pickL('wake'), 2.6, 3); react('teary', 2, 3); SFX.ready();
  H.lockAnnounce('恢复了,可以操作了');
}
export function lockedTap(el: any) {
  const g = G;
  if (el) { el.classList.remove('nope'); void el.offsetWidth; el.classList.add('nope'); }
  SFX.nope();
  if (g && g.lockSay <= 0) { g.lockSay = 2.4; say(pickL('locked'), 1.6, 2); }
}
export const locked = () => !!(G && G.screen === 'game' && G.brk > 0 && !G.over);

export function startUrge() {
  const g = G, kind = g.orders.length ? 'add' : 'allin';
  g.urge = { t: 3.2, d: 3.2, kind };
  const el = $('#qte');
  if (el) {
    ($('#qte-txt') as HTMLElement).textContent = kind === 'add' ? '扛不住了……加仓摊平吧……' : '好想梭哈……全部赢回来……';
    el.classList.remove('hidden');
  }
  SFX.urge(); shake(4);
}
export function clearUrge() {
  G.urge = null;
  $('#qte') && ($('#qte') as HTMLElement).classList.add('hidden');
}
export function resistUrge() {
  const g = G;
  if (!g || !g.urge) return;
  clearUrge();
  g.san = clamp(g.san + 6, 0, 100);
  g.stats.urgeOK++;
  if (g.dstat) g.dstat.urgeOK++;
  g.nextUrge = g.tick + ri(80, 150);
  say(pickL('urgeResist'), 2);
  SFX.click(); react('determined', 1.4, 3);
}
export function failUrge() {
  const g = G, k = g.urge && g.urge.kind;
  clearUrge();
  g.stats.urgeFail++;
  if (g.dstat) g.dstat.urgeFail++;
  g.nextUrge = g.tick + ri(90, 160);
  if (g.eyes) setEyes(false, true);
  const m = Math.min(g.acct.bal, Math.max(5000, g.acct.bal * .5));
  if (m >= 1000) placeOrder(rnd() < .5 ? 1 : -1, m, levCap(), 'urge');
  say(pickL('urgeFail'), 2.4, 2);
  shake(6); react('broken', 1.8, 4);
}
export function urgeUpdate(dt: number) {
  const g = G;
  if (!g || g.brk > 0 || g.awk || g.sessionOver) return;
  if (!g.urge && !g.eyes && g.san < 20 && g.tick >= g.nextUrge) startUrge();
  if (g.urge) {
    g.urge.t -= dt;
    const f = $('#qte-fill');
    if (f) (f as HTMLElement).style.width = clamp(g.urge.t / g.urge.d * 100, 0, 100) + '%';
    if (g.urge.t <= 0) failUrge();
  }
}

export function awaken() {
  const g = G;
  if (!liveOK() || g.rev < 100 || g.awk || g.brk > 0) return;
  const dir = rnd() < .5 ? 1 : -1;
  g.awk = { left: 72, n: 72, dir, shown: rnd() < .9 ? dir : -dir };
  g.rev = 0; g.stats.awk++;
  g.san = Math.max(g.san, 55); g.speed = 1;
  if (g.urge) clearUrge();
  if (g.eyes) setEyes(false, true);
  g.levBefore = g.lev; g.lev = 5000;
  splash('觉醒', '叮——!', 'awk');
  fxSpeed(1.4); SFX.awaken(); fxAwaken(); shake(6);
  subsShow('世界在她眼里慢了下来。');
  setTimeout(() => { if (G === g && g.awk && !g.over) say(pickL('awaken'), 3, 3); }, 3100);
  toast(`觉醒:时间变慢 · 杠杆上限 5000× · 预感:${g.awk.shown > 0 ? '要涨' : '要跌'}`);
  ge('awk');
}
export function endAwaken() {
  const g = G;
  g.awk = null;
  if (g.orders.length) closeAll('auto');
  g.lev = Math.min(g.levBefore || 100, levCap());
  if (!g.over) { splash('结算', '觉醒结束', 'awk'); say(pickL('awakenEnd'), 2.5, 2); }
}
export function setEyes(on: boolean, forced?: boolean) {
  const g = G;
  if (on && (!canTrade() || !g.orders.length)) {
    if (on && !g.orders.length) toast('先下一单才能闭眼');
    return;
  }
  g.eyes = on;
  $('#eyes-cover') && ($('#eyes-cover') as HTMLElement).classList.toggle('hidden', !on);
  const lbl = $('#eyes-lbl');
  if (lbl) lbl.textContent = on ? '睁眼' : '闭眼扛单';
  if (on) {
    g.eyesEq = equity();
    say(pickL('eyesOn'), 2.5);
    fxEyelid();
  } else {
    if (!forced) say(pickL('eyesOff'), 2);
    const d = equity() - g.eyesEq;
    toast(`闭眼期间:${syen(d)}`);
    if (!forced) react(d >= 0 ? 'happy' : 'shock', 1.4, 2);
    fxEyelid();
  }
}
export function breath() {
  const g = G;
  if (!liveOK() || g.breathCD > 0 || g.brk > 0) return;
  g.breathCD = 9;
  g.san = clamp(g.san + 12, 0, 100);
  say(pickL('breath'), 2);
  SFX.breath(); fxBreath(); react('calm', 1.7, 2);
}

/* ============ 群聊 ============ */
export function queueFeed(id: string, text: string, delay?: number) {
  G.feedQ.push({ due: G.tick + (delay || 0), id, text });
}
export function feedTick() {
  const g = G;
  for (let i = g.feedQ.length - 1; i >= 0; i--) {
    if (g.feedQ[i].due <= g.tick) {
      const f = g.feedQ.splice(i, 1)[0];
      feedPost(f.id, f.text);
    }
  }
  while (g.drama && g.drama.length && g.drama[0].min <= g.minute) {
    const x = g.drama.shift();
    feedPost(x.who, x.t);
  }
  if (--g.chatT <= 0) {
    g.chatT = ri(70, 150);
    feedPost('rand', pick(CHAT));
  }
  const n = g.candles.length;
  if (n > 2 && g.tid % 8 === 0) {
    const a = g.candles[n - 2].o, mv = (g.price - a) / a;
    if (Math.abs(mv) > .0016 && !g.flags.mvT) {
      g.flags.mvT = 1;
      feedPost('rand', mv > 0 ? '卧槽这根阳线!!' : '谁在砸盘??');
      setTimeout(() => { if (G === g) g.flags.mvT = 0; }, 6000);
    }
  }
}

/* ============ 测试桥 ============ */
export function stepTicks(n: number) {
  for (let i = 0; i < n; i++) {
    if (!G || G.sessionOver || G.screen !== 'game') break;
    tick();
  }
}
