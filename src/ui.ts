/* ============ UI 层:表情状态机 / HUD / 群聊 / 气泡 / 面板 ============ */
import { $, $$, clamp, lerp, yen, syen, wan, hhmm, dayName, paceAt, C, HELP_HTML, ACC, RAND_ACC, vr } from './config';
import { G, H, equity, upnl, liqMid, margin, usedMargin, levCap, effLev, canTrade, locked, resources, itemsLeft, orderPnl, placeOrder, closeOrder, closeAll } from './core';
import { toast, splash, appRect, fxHearts } from './fx';
import { SFX, SND, auInit } from './audio';
import { renderIcons, setIcon, icon } from './icons';

const ITEM_ICONS: Record<string, string> = { guitar: 'guitar', figure: 'sparkles', console: 'gamepad-2', monitor: 'monitor' };

/* ============ 表情状态机 ============ */
export const FACE = {
  mood: 'normal', pulse: null as any, blinkT: 1.2, blink: 0, dbl: 0,
  cur: { eo: 1, bt: 0, by: 0, mc: .12, mo: 0, bl: .12, te: 0, sw: 0 },
};
export function react(mood: string, dur = 1.6, prio = 2) {
  if (FACE.pulse && FACE.pulse.t > 0 && FACE.pulse.prio > prio) return;
  FACE.pulse = { mood, t: dur, prio };
}
export function faceSnap(mood: string) {
  FACE.mood = mood; FACE.pulse = null;
}
export function faceStep(dt: number) {
  if (FACE.pulse) {
    FACE.pulse.t -= dt;
    if (FACE.pulse.t <= 0) FACE.pulse = null;
    else FACE.mood = FACE.pulse.mood;
  }
  // 眨眼
  FACE.blinkT -= dt;
  if (FACE.blinkT <= 0) { FACE.blinkT = 1.2 + Math.random() * 2.4; FACE.dbl = Math.random() < .18 ? 1 : 0; }
  const inBlink = FACE.blinkT < .12 || (FACE.dbl && FACE.blinkT < .3);
  FACE.blink = lerp(FACE.blink, inBlink ? 1 : 0, clamp(dt * 18, 0, 1));
}

/* ============ 对话气泡 ============ */
export const BUB = { text: '……', shown: 99, t: 0, prio: 0, talking: false, think: false, who: 'me' };
const PUNCT = /[\s，。！？、…—,.!?~～“”"'「」（）()♡·：:；;]/;
const mouthAt = (text: string, shown: number) => {
  const ch = text[Math.min(text.length - 1, Math.floor(shown))] || '';
  return !PUNCT.test(ch) && Math.floor(shown / 2.2) % 2 === 0;
};
export function say(text: string, dur = 2.5, prio = 1, think = false, who = 'me') {
  if (!text) return;
  if (BUB.t > 0 && prio < BUB.prio) return;
  BUB.text = text; BUB.shown = 0; BUB.t = dur + text.length * .045; BUB.prio = prio; BUB.think = think; BUB.who = who;
  const box = $('#bubble');
  if (box) {
    box.classList.toggle('loud', !think && who !== 'cat' && (prio >= 3 || /！！|[!！]{2}/.test(text)));
    box.classList.toggle('think', think);
    box.classList.toggle('cat', who === 'cat');
    box.classList.remove('dim');
  }
  const tag = $('#bubble-who');
  if (tag) tag.textContent = who === 'cat' ? '臭臭(猫):' : '';
}
export function bubbleUpdate(dt: number) {
  const el = $('#bubble-txt'), box = $('#bubble');
  if (!el || !box) return;
  if (BUB.shown < BUB.text.length) {
    BUB.shown = Math.min(BUB.text.length, BUB.shown + dt * 26);
    el.textContent = BUB.text.slice(0, Math.ceil(BUB.shown));
    BUB.talking = true;
  } else {
    if (el.textContent !== BUB.text) el.textContent = BUB.text;
    BUB.talking = false;
  }
  if (BUB.t > 0) { BUB.t -= dt; box.classList.remove('dim'); }
  else { BUB.prio = 0; box.classList.add('dim'); }
}
export const mouthOpen = () => (BUB.talking && !BUB.think) ? (mouthAt(BUB.text, BUB.shown) ? 1 : 0) : 0;

/* ============ 群聊(微信气泡) ============ */
export function feedPost(id: string, text: string) {
  if (!text) return;
  const A: any = id === 'rand' ? RAND_ACC[Math.floor(Math.random() * RAND_ACC.length)] : ACC[id];
  if (!A) return;
  const list = $('#feed-list');
  if (!list) return;
  const me = id === 'me', sys = id === 'news';
  const li = document.createElement('li');
  li.className = 'msg' + (me ? ' me' : '') + (sys ? ' sys news' : '');
  li.style.animation = 'fdin .3s ease';
  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  bubble.textContent = text;
  if (sys) {
    li.appendChild(bubble);
  } else {
    const av = document.createElement('div');
    av.className = 'avatar';
    av.textContent = me ? '我' : A.av;
    const body = document.createElement('div');
    body.className = 'mbody';
    if (!me) {
      const nm = document.createElement('div');
      nm.className = 'mname';
      nm.textContent = A.name;
      body.appendChild(nm);
    }
    body.appendChild(bubble);
    li.appendChild(av);
    li.appendChild(body);
  }
  list.appendChild(li);
  while (list.children.length > 40) (list.lastChild as HTMLElement).remove();
  list.scrollTop = list.scrollHeight;
  // 会话列表预览
  const prev = $('#wx-prev');
  if (prev && !sys) prev.textContent = (me ? '我:' : '') + text;
  const t = $('#wx-time');
  if (t && !sys) t.textContent = G ? hhmm(G.minute) : '';
}
let fdinStyle = false;
if (!fdinStyle) {
  fdinStyle = true;
  const st = document.createElement('style');
  st.textContent = '@keyframes fdin{from{opacity:0;transform:translateY(-5px)}}';
  document.head.appendChild(st);
}

// ---- 下单台状态 ----
export const TICKET = { dir: 1, amount: 10000 };

// ---- 账户 · 订单表 · 下单预览 ----
const rowEls = new Map<number, HTMLElement>();
export function renderOrders() {
  const body = $('#orders-body'); if (!body || !G) return;
  const orders = G.orders as any[];
  const cnt = $('#orders-count'); if (cnt) cnt.textContent = String(orders.length);
  for (const [id, el] of [...rowEls]) {
    if (!orders.some((o: any) => o.id === id)) { el.remove(); rowEls.delete(id); }
  }
  if (!orders.length && !body.querySelector('.tb-empty')) {
    body.innerHTML = '<div class="tb-empty">暂无持仓 · 在右侧下单台下一单试试</div>';
    rowEls.clear();
  }
  for (const o of orders) {
    body.querySelector('.tb-empty')?.remove();
    let el = rowEls.get(o.id);
    if (!el) {
      el = document.createElement('div');
      el.className = 'tb-row';
      el.innerHTML = '<span class="c-id" data-l="订单"></span><span class="c-time" data-l="时间"></span><span class="c-dir" data-l="方向"></span><span class="c-avg" data-l="开仓价"></span><span class="c-not" data-l="名义金额"></span><span class="c-lev" data-l="杠杆"></span><span class="c-mar" data-l="保证金"></span><span class="c-liq" data-l="爆仓价"></span><span class="c-pnl" data-l="浮动盈亏"></span><span class="c-act"><button data-oc="' + o.id + '">平仓</button></span>';
      body.appendChild(el);
      rowEls.set(o.id, el);
    }
    const pnl = orderPnl(o);
    el.querySelector('.c-id')!.textContent = '#' + o.id;
    el.querySelector('.c-time')!.textContent = hhmm(o.t0 * 2.5);
    const dEl = el.querySelector('.c-dir')!;
    dEl.textContent = o.dir > 0 ? '做多 ▲' : '做空 ▼';
    dEl.className = 'c-dir ' + (o.dir > 0 ? 'dir-up' : 'dir-dn');
    el.querySelector('.c-avg')!.textContent = o.avg.toFixed(3);
    el.querySelector('.c-not')!.textContent = '¥' + wan(o.q * o.avg);
    el.querySelector('.c-lev')!.textContent = '×' + o.lev;
    el.querySelector('.c-mar')!.textContent = yen(o.margin);
    el.querySelector('.c-liq')!.textContent = o.liq.toFixed(3);
    const pEl = el.querySelector('.c-pnl')!;
    pEl.textContent = syen(pnl);
    pEl.className = 'c-pnl ' + (pnl >= 0 ? 'up' : 'dn');
  }
}


/* ============ HUD ============ */
let lastPosSig = '';
export function hud() {
  const g = G; if (!g) return;
  const E = equity(), P = g.pos;
  const eqEl = $('#h-eq');
  if (eqEl) {
    eqEl.textContent = '¥' + Math.round(E).toLocaleString('en-US');
    eqEl.className = 'hval ' + (E >= g.dayStartEq ? 'h-val-dn' : 'h-val-up');
  }
  const balEl = $('#h-bal'); if (balEl) balEl.textContent = yen(g.acct.bal);
  const priceEl = $('#price');
  if (priceEl) {
    priceEl.textContent = g.price.toFixed(2);
    const up = g.candles.length > 1 && g.price >= g.candles[g.candles.length - 1].o;
    priceEl.className = up ? 'up' : 'down';
  }
  const pnlEl = $('#pnl');
  if (pnlEl) {
    if (P) {
      const u = upnl();
      pnlEl.textContent = syen(u) + '  ' + (u >= 0 ? '▲' : '▼');
      pnlEl.className = u >= 0 ? 'up' : 'down';
    } else { pnlEl.textContent = '空仓'; pnlEl.className = ''; }
  }
  // 安全条:离强平线的距离
  const safeEl = $('#h-safe'), safeV = $('#h-safev');
  if (safeEl) {
    let ratio = 1;
    if (P) {
      const m = margin(), base = g.acct.bal + g.acct.credit, lm = liqMid()!;
      const dist = Math.abs(g.price - lm), cushion = Math.abs(g.price - P.avg) + dist;
      ratio = clamp((E - C.STOP * m) / Math.max(1, g.dayStartEq), 0, 1);
      ratio = clamp(dist / Math.max(1e-9, Math.abs(g.price - P.avg) + dist), 0, 1);
      if (E < C.STOP * m * 1.6) ratio = Math.min(ratio, .18);
    }
    (safeEl as HTMLElement).style.width = (ratio * 100).toFixed(1) + '%';
    (safeEl as HTMLElement).style.background = ratio < .25 ? 'linear-gradient(90deg,#FF3B4E,#FF2E88)' : 'linear-gradient(90deg,#00E07A,#FFD21A)';
    if (safeV) safeV.textContent = P ? Math.round(ratio * 100) + '%' : '—';
  }
  const sanEl = $('#h-san'), sanV = $('#h-sanv');
  if (sanEl) (sanEl as HTMLElement).style.width = g.san.toFixed(0) + '%';
  if (sanV) sanV.textContent = g.san.toFixed(0);
  const revEl = $('#h-rev'), revV = $('#h-revv');
  if (revEl) (revEl as HTMLElement).style.width = g.rev.toFixed(0) + '%';
  if (revV) revV.textContent = g.rev.toFixed(0);
  const tSan = $('#tray-san'); if (tSan) (tSan as HTMLElement).style.width = g.san.toFixed(0) + '%';
  const tAwk = $('#tray-awk'); if (tAwk) (tAwk as HTMLElement).style.width = g.rev.toFixed(0) + '%';
  const tClock = $('#tb-clock'); if (tClock) tClock.textContent = hhmm(g.minute);
  const tDay = $('#tb-day'); if (tDay) tDay.textContent = dayName(g.day);
  // 桌面小组件
  const wdn = $('#w-daynum'); if (wdn) wdn.textContent = String(g.day + 1).padStart(2, '0');
  const wg = $('#w-gday'); if (wg) wg.textContent = dayName(g.day);
  const wgo = $('#w-goal'); if (wgo) wgo.textContent = '今日目标进度线 ' + wan(paceAt(g.day));
  const wm = $('#w-mood'); if (wm) wm.textContent = g.dm ? g.dm.name : '—';
  const wt = $('#w-moodtip'); if (wt) wt.textContent = g.dm ? g.dm.tip : '';
  const wi = $('#w-moodicon');
  if (wi) {
    const icons: Record<string, string> = { trend: 'sun', chop: 'waves', needle: 'zap', quiet: 'cloud-fog', nervy: 'wind', storm: 'tornado', fake: 'drama' };
    const name = icons[g.dm ? g.dm.id : ''] || 'sun';
    wi.innerHTML = '';
    wi.appendChild(icon(name));
    renderIcons();
  }
  const levEl = $('#h-lev');
  if (levEl) levEl.textContent = P ? '×' + Math.round(effLev()) : '×' + g.lev;
  const clk = $('#clock'); if (clk) clk.textContent = hhmm(g.minute);
  const dchip = $('#day-chip'); if (dchip) dchip.textContent = dayName(g.day);
  const mchip = $('#mood-chip');
  if (mchip) mchip.textContent = '盘面:' + g.dm.name + (g.awk ? ' · 觉醒中' : '');
  const nchip = $('#news-chip');
  if (nchip) {
    const next = g.evs.find((e: any) => !e.done && e.min > g.minute);
    if (next && next.min - g.minute <= 40) {
      nchip.classList.remove('hidden');
      nchip.textContent = `★${next.stars} ${next.plain} T-${Math.max(0, Math.round(next.min - g.minute))}min`;
    } else if (next && next.stars >= 3 && next.min - g.minute <= 120) {
      nchip.classList.remove('hidden');
      nchip.textContent = `预告 ${hhmm(next.min)} ${next.plain} ★${next.stars}`;
    } else nchip.classList.add('hidden');
  }
  const awkBtn = $('#btn-awk') as any;
  if (awkBtn) {
    awkBtn.disabled = !(g.rev >= 100 && !g.awk && g.brk <= 0);
    const fill = $('#awk-fill');
    if (fill) (fill as HTMLElement).style.width = (g.awk ? 100 : g.rev) + '%';
  }
const ae = $('#acc-equity'); if (ae) ae.textContent = yen(equity());
const af = $('#acc-free'); if (af) af.textContent = yen(Math.max(0, G.acct.bal));
const am2 = $('#acc-margin'); if (am2) am2.textContent = yen(usedMargin());
const au = $('#acc-upnl');
if (au) {
  const u = upnl();
  au.textContent = G.orders.length ? syen(u) : '—';
  au.className = G.orders.length ? (u >= 0 ? 'up' : 'dn') : '';
}
const acn = $('#acc-count'); if (acn) acn.textContent = String(G.orders.length);
// 下单预览
const tkLev = Math.min(G.lev, levCap());
const tkAvg = G.price;
const tkLiq = TICKET.dir > 0 ? tkAvg * (1 - .8 / tkLev) : tkAvg * (1 + .8 / tkLev);
const tn = $('#tk-notional'); if (tn) tn.textContent = '≈ ' + yen(TICKET.amount * tkLev);
const tl = $('#tk-liq');
if (tl) tl.textContent = `预估爆仓价 ${tkLiq.toFixed(3)} · 可用 ${wan(Math.max(0, G.acct.bal))}`;
renderOrders();
  const levBtns = $$('.lev');
  for (const b of levBtns) {
    b.classList.toggle('on', Number(b.getAttribute('data-lev')) === g.lev);
    const v = Number(b.getAttribute('data-lev'));
    (b as HTMLElement).style.opacity = v > levCap() ? '.35' : '1';
  }
  const breathBtn = $('#btn-breath') as any;
  if (breathBtn) {
    const cd = g.breathCD;
    breathBtn.style.opacity = cd > 0 ? '.5' : '1';
    const small = breathBtn.querySelector('small');
    if (small) small.textContent = cd > 0 ? `B · ${cd.toFixed(0)}s` : 'B';
  }
}

/* ============ modal / sheet ============ */
export function modal(title: string, html: string, buttons: { t: string; primary?: boolean; fn: () => void }[] = [], onClose?: () => void) {
  const mask = $('#modal-mask');
  if (!mask) return;
  ($('#modal-title') as HTMLElement).textContent = title;
  ($('#modal-body') as HTMLElement).innerHTML = html;
  const btns = $('#modal-btns') as HTMLElement;
  btns.innerHTML = '';
  for (const b of buttons) {
    const el = document.createElement('button');
    el.className = 'mbtn' + (b.primary ? ' primary' : '');
    el.textContent = b.t;
    el.onclick = () => { b.fn(); };
    btns.appendChild(el);
  }
  (mask as any)._onClose = onClose;
  mask.classList.remove('hidden');
}
export function closeModal() {
  const mask = $('#modal-mask');
  if (!mask) return;
  mask.classList.add('hidden');
  const f = (mask as any)._onClose;
  (mask as any)._onClose = null;
  if (f) f();
}
export function rulesModal(after?: () => void) {
  modal('玩法 · HOW TO PLAY', HELP_HTML, [{ t: '知道了', primary: true, fn: () => { closeModal(); if (after) after(); } }]);
}

export function openSheet(broke = false) {
  const mask = $('#sheet-mask');
  if (!mask) return;
  ($('#sheet-title') as HTMLElement).textContent = broke ? '钱不够了 · 补给' : '入金 · 补给';
  sheetRefresh();
  mask.classList.remove('hidden');
}
export function closeSheet() {
  $('#sheet-mask') && ($('#sheet-mask') as HTMLElement).classList.add('hidden');
}
export function sheetRefresh() {
  const body = $('#sheet-body');
  if (!body || !G) return;
  const a = G.acct;
  const rows: string[] = [];
  rows.push(`<div class="dep-row"><div class="di" data-ic="wallet"></div><div class="dn"><b>生活费</b><small>可入金 ${yen(a.cash)} · 理智 −6/次</small></div>
    <button data-dep="cash1" ${a.cash <= 0 ? 'disabled' : ''}>+¥5万</button>
    <button data-dep="cashAll" ${a.cash <= 0 ? 'disabled' : ''}>全部</button></div>`);
  rows.push(`<div class="dep-row"><div class="di" data-ic="credit-card"></div><div class="dn"><b>信用卡${a.ccOK ? '' : ' · 未开通'}</b><small>额度 ${yen(a.ccLeft)} · 理智 −14/次${a.ccDebt ? ' · 已欠 ' + yen(a.ccDebt) : ''}</small></div>
    <button data-dep="cc1" ${!a.ccOK || a.ccLeft <= 0 ? 'disabled' : ''}>+¥5万</button>
    <button data-dep="ccAll" ${!a.ccOK || a.ccLeft <= 0 ? 'disabled' : ''}>全部</button></div>`);
  for (const it of G.items) {
    rows.push(`<div class="dep-row"><div class="di" data-ic="${ITEM_ICONS[it.id] || 'star'}"></div>
      <div class="dn"><b>${it.name}</b><small>${it.sold ? '已卖掉' : '可卖 ' + yen(it.val) + ' · 理智 −10'}</small></div>
      <button data-sell="${it.id}" ${it.sold ? 'disabled' : ''}>卖掉</button></div>`);
  }
  rows.push(`<div class="dep-row"><div class="di" data-ic="undo-2"></div><div class="dn"><b>出金到生活费</b><small>余额 ${yen(a.bal)} · 需无持仓</small></div>
    <button data-wd="1" ${G.pos ? 'disabled' : ''}>出金 ¥5万</button></div>`);
  body.innerHTML = rows.join('');
  for (const ic of $$('[data-ic]', body)) {
    ic.appendChild(icon(ic.getAttribute('data-ic')!));
  }
  for (const b of $$('button[data-dep]', body)) {
    b.addEventListener('click', () => {
      auInit(); SFX.tap();
      const k = b.getAttribute('data-dep');
      if (k === 'cash1') import('./core').then(m => m.deposit(50000, 'cash'));
      if (k === 'cashAll') import('./core').then(m => m.deposit(G.acct.cash, 'cash'));
      if (k === 'cc1') import('./core').then(m => m.deposit(50000, 'cc'));
      if (k === 'ccAll') import('./core').then(m => m.deposit(G.acct.ccLeft, 'cc'));
    });
  }
  for (const b of $$('button[data-sell]', body)) {
    b.addEventListener('click', () => {
      auInit(); SFX.tap();
      import('./core').then(m => m.sellItem(b.getAttribute('data-sell')!));
    });
  }
  for (const b of $$('button[data-wd]', body)) {
    b.addEventListener('click', () => {
      auInit(); SFX.tap();
      import('./core').then(m => m.withdraw(50000));
    });
  }
  renderIcons();
}

/* ============ 音量设置 ============ */
export function applySound(user = false) {
  const btn = $('#btn-snd');
  if (btn) {
    setIcon(btn, SND.sound ? 'volume-2' : 'volume-x');
    (btn as HTMLElement).title = SND.sound ? '声音:开' : '声音:关';
    btn.classList.toggle('on', SND.sound);
  }
  const mute = $('#btn-mute');
  if (mute) setIcon(mute, SND.sound ? 'volume-2' : 'volume-x');
  if (SND.sound && user) auInit();
}

/* ============ 提示气泡(引导) ============ */
export function lockAnnounce(t: string) {
  const el = $('#sr-live');
  if (el) { el.textContent = ''; setTimeout(() => { el.textContent = t; }, 30); }
}


/* ============ 下单台交互 ============ */
export function initTicket() {
  const seg = $('#tk-dir');
  if (seg) seg.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('[data-dir]') as HTMLElement;
    if (!b) return;
    TICKET.dir = Number(b.getAttribute('data-dir'));
    for (const x of $$('#tk-dir .seg-b')) x.classList.toggle('on', x === b);
    const pl = $('#btn-place');
    if (pl) pl.classList.toggle('sell', TICKET.dir < 0);
    SFX.click();
  });
  const chips = $('#tk-chips');
  if (chips) chips.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('[data-amt]') as HTMLElement;
    if (!b) return;
    const v = b.getAttribute('data-amt');
    const bal = G ? G.acct.bal : 0;
    TICKET.amount = v === 'all' ? bal : v === 'half' ? Math.floor(bal / 2) : Number(v);
    const inp = $('#tk-amount') as HTMLInputElement;
    if (inp) inp.value = String(Math.max(100, Math.round(TICKET.amount)));
    SFX.click();
  });
  const inp = $('#tk-amount') as HTMLInputElement;
  if (inp) inp.addEventListener('input', () => { TICKET.amount = Math.max(100, Number(inp.value) || 0); });
  const place = $('#btn-place');
  if (place) place.addEventListener('click', () => {
    SFX.tap();
    placeOrder(TICKET.dir, TICKET.amount, G.lev, 'me');
  });
  const all = $('#btn-close-all');
  if (all) all.addEventListener('click', () => { closeAll('me'); SFX.tap(); });
  const body = $('#orders-body');
  if (body) body.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('[data-oc]') as HTMLElement;
    if (b) closeOrder(Number(b.getAttribute('data-oc')), 'me');
  });
}
