/* ============ macOS 桌面交互:窗口管理 / Dock / 菜单栏 ============
   交互原则(对齐 macOS):
   - 拖动 1:1 跟手;拖动中用 transform 合成层,松手再烘焙进 left/top
   - 缩放四边+四角;缩放期间锚定对边;指针捕获保证出界不丢
   - 双击标题栏 = 缩放还原;红绿灯点击即生效
   - 任何交互前先把窗口归一化为 left/top/width/height,杜绝坐标系跳变
=============================================================== */
import { $, $$, clamp } from './config';

let zTop = 30;

/* 归一化:把任何定位方式的窗口都换成 left/top/width/height,清掉 transform */
function normalize(win: HTMLElement) {
  const desk = document.getElementById('desktop');
  const r = win.getBoundingClientRect();
  const d = desk && desk.getClientRects().length ? desk.getBoundingClientRect() : { left: 0, top: 0 };
  win.style.transform = '';
  win.style.left = (r.left - d.left) + 'px';
  win.style.top = (r.top - d.top) + 'px';
  win.style.width = r.width + 'px';
  win.style.height = r.height + 'px';
  win.style.right = 'auto';
  win.style.bottom = 'auto';
}
function focusWin(win: HTMLElement) {
  win.style.zIndex = String(++zTop);
  for (const w of $$('.win')) w.classList.toggle('focused', w === win);
}
function syncDock() {
  for (const d of $$('.dock-item[data-open]')) {
    const id = d.getAttribute('data-open');
    const win = document.getElementById(id!);
    if (win && win.classList.contains('win') && !win.classList.contains('hidden')) {
      (d as HTMLElement).classList.add('running');
    }
  }
}
function bounce(el: HTMLElement) {
  el.style.transition = 'transform .3s';
  el.style.transform = 'translateY(-14px)';
  setTimeout(() => { el.style.transform = ''; }, 320);
  os('app:' + el.getAttribute('data-open'));
}
export function os(action: string) {
  window.dispatchEvent(new CustomEvent('os-action', { detail: action }));
}

/* ---------- 拖动(标题栏) ---------- */
function makeDraggable(win: HTMLElement) {
  const bar = win.querySelector('[data-drag]') as HTMLElement | null;
  if (!bar) return;
  let sx = 0, sy = 0, sl = 0, st = 0, dragging = false;
  bar.style.touchAction = 'none';
  bar.addEventListener('pointerdown', (e: PointerEvent) => {
    const t = e.target as HTMLElement;
    if (t.closest('.lights') || t.closest('button') || t.closest('.rz')) return;
    if (win.classList.contains('zoomed')) return;
    dragging = true;
    normalize(win);                       // 先归一化,杜绝坐标系跳变
    sl = parseFloat(win.style.left) || 0;
    st = parseFloat(win.style.top) || 0;
    sx = e.clientX; sy = e.clientY;
    try { bar.setPointerCapture(e.pointerId); } catch (err) { }
    win.classList.add('interacting');
    focusWin(win);
  });
  bar.addEventListener('pointermove', (e: PointerEvent) => {
    if (!dragging) return;
    const desk = document.getElementById('desktop');
    const dw = desk ? desk.clientWidth : window.innerWidth;
    const dh = desk ? desk.clientHeight : window.innerHeight;
    // 不允许拖出可视区:至少保留 90px 标题可抓
    const nx = clamp(sl + e.clientX - sx, -win.offsetWidth + 90, dw - 90);
    const ny = clamp(st + e.clientY - sy, 0, dh - 40);
    win.style.transform = `translate(${nx - sl}px,${ny - st}px)`;   // 合成层位移,跟手
  });
  const end = (e: PointerEvent) => {
    if (!dragging) return;
    dragging = false;
    try { bar.releasePointerCapture(e.pointerId); } catch (err) { }
    normalize(win);                       // 松手烘焙,和缩放坐标系保持一致
    win.classList.remove('interacting');
  };
  bar.addEventListener('pointerup', end);
  bar.addEventListener('pointercancel', end);
  // 双击标题栏 = 缩放(自实现双击检测,不依赖浏览器 dblclick 合成)
  let lastTap = 0, lastX = 0, lastY = 0;
  bar.addEventListener('pointerdown', (e: PointerEvent) => {
    const t = e.target as HTMLElement;
    if (t.closest('.lights') || t.closest('button') || t.closest('.rz')) return;
    const now = performance.now();
    if (now - lastTap < 700 && Math.abs(e.clientX - lastX) < 10 && Math.abs(e.clientY - lastY) < 10) {
      lastTap = 0;
      dragging = false;
      win.classList.remove('interacting');
      try { bar.releasePointerCapture(e.pointerId); } catch (err) { }
      toggleZoom(win);
    } else {
      lastTap = now; lastX = e.clientX; lastY = e.clientY;
    }
  });
  bar.addEventListener('dblclick', (e: MouseEvent) => {
    const t = e.target as HTMLElement;
    if (t.closest('.lights') || t.closest('button') || t.closest('.rz')) return;
    toggleZoom(win);
  });
}

/* ---------- 缩放(四边 + 四角) ---------- */
function makeResizable(win: HTMLElement) {
  const handles = win.querySelectorAll('[data-rz]') as NodeListOf<HTMLElement>;
  if (!handles.length) return;
  let sx = 0, sy = 0, sw = 0, sh = 0, sl = 0, st = 0, dir = 'se', resizing = false;
  for (const h of handles) {
    h.style.touchAction = 'none';
    h.addEventListener('pointerdown', (e: PointerEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (win.classList.contains('zoomed')) return;
      resizing = true;
      dir = h.getAttribute('data-rz') || 'se';
      normalize(win);                     // 归一化后再量,和拖动同一坐标系
      sl = parseFloat(win.style.left) || 0;
      st = parseFloat(win.style.top) || 0;
      sw = win.offsetWidth; sh = win.offsetHeight;
      sx = e.clientX; sy = e.clientY;
      try { h.setPointerCapture(e.pointerId); } catch (err) { }
      win.classList.add('interacting');
      focusWin(win);
    });
    h.addEventListener('pointermove', (e: PointerEvent) => {
      if (!resizing) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      let L = sl, T = st, W = sw, Hh = sh;
      const desk = document.getElementById('desktop');
      const maxW = (desk ? desk.clientWidth : window.innerWidth) - L - 4;
      const maxH = (desk ? desk.clientHeight : window.innerHeight) - T - 4;
      if (dir.indexOf('e') >= 0) W = clamp(sw + dx, 320, maxW);
      if (dir.indexOf('s') >= 0) Hh = clamp(sh + dy, 260, maxH);
      if (dir.indexOf('w') >= 0) {
        W = clamp(sw - dx, 320, sl + sw - 4);
        L = sl + (sw - W);
      }
      if (dir.indexOf('n') >= 0) {
        Hh = clamp(sh - dy, 260, st + sh - 4);
        T = st + (sh - Hh);
      }
      win.style.left = L + 'px';
      win.style.top = T + 'px';
      win.style.width = W + 'px';
      win.style.height = Hh + 'px';
    });
    const end = (e: PointerEvent) => {
      if (!resizing) return;
      resizing = false;
      try { h.releasePointerCapture(e.pointerId); } catch (err) { }
      win.classList.remove('interacting');
    };
    h.addEventListener('pointerup', end);
    h.addEventListener('pointercancel', end);
  }
}

/* ---------- 缩放(绿灯 / 双击):最大化,再点还原 ---------- */
function toggleZoom(win: HTMLElement) {
  if (!win.classList.contains('zoomed')) {
    normalize(win);
    win.dataset.restore = win.getAttribute('style') || '';
    win.classList.add('zoomed');
  } else {
    win.classList.remove('zoomed');
    const saved = win.dataset.restore;
    if (saved) win.setAttribute('style', saved);
    else normalize(win);
  }
  focusWin(win);
}

/* ---------- 菜单栏 ---------- */
interface MenuItem { t: string; k?: string; key?: string; hr?: boolean; dim?: boolean; }
const MENUS: Record<string, MenuItem[]> = {
  apple: [
    { t: '关于这台电脑', k: 'about' },
    { t: '系统设置…', k: 'app:settings' },
    { t: '回到标题', k: 'totitle' },
  ],
  app: [
    { t: '关于 NEON TRADE', k: 'about' },
    { t: '隐藏窗口', k: 'hide-focus', key: '⌘H' },
    { t: '全部显示', k: 'show-all' },
  ],
  file: [
    { t: '新交易日(重开)', k: 'newgame', key: '⌘N' },
    { t: '入金 · 资金管理', k: 'deposit', key: 'D' },
    { t: '关闭窗口', k: 'close-focus', key: '⌘W' },
  ],
  edit: [
    { t: '撤销', dim: true, key: '⌘Z' },
    { t: '剪切', dim: true, key: '⌘X' },
    { t: '拷贝', dim: true, key: '⌘C' },
    { t: '粘贴', dim: true, key: '⌘V' },
  ],
  view: [
    { t: '缩放窗口', k: 'zoom-focus' },
    { t: '显示 / 隐藏韭菜群', k: 'toggle-chat' },
    { t: '红涨绿跌 / 绿涨红跌', k: 'cc' },
    { t: '壁纸:流体渐变', k: 'wall:fluid' },
    { t: '壁纸:晨曦', k: 'wall:dawn' },
    { t: '壁纸:深海', k: 'wall:ocean' },
    { t: '壁纸:夜幕', k: 'wall:night' },
    { t: '壁纸:极简紫', k: 'wall:mono' },
    { t: '壁纸:Bing 每日图片', k: 'wall:bing' },
    { t: '壁纸:Bing 换一张', k: 'wall:bing-next' },
  ],
  trade: [
    { t: '做多', k: 'long', key: '↑' },
    { t: '做空', k: 'short', key: '↓' },
    { t: '平仓', k: 'close-pos', key: 'Space' },
    { t: '深呼吸', k: 'breath', key: 'B' },
    { t: '闭眼扛单', k: 'eyes', key: 'E' },
    { t: '觉醒', k: 'awaken', key: 'A' },
    { t: '快进', k: 'fast', key: 'F' },
    { t: '暂停 / 继续', k: 'pause', key: 'P' },
  ],
  window: [
    { t: 'NEON TRADE', k: 'win:app-window' },
    { t: '韭菜群', k: 'win:chat-window' },
    { t: '最小化', k: 'min-focus' },
    { t: '全部显示', k: 'show-all' },
  ],
  help: [
    { t: '玩法指南', k: 'help', key: '?' },
    { t: '风险提示', k: 'risk' },
  ],
};
let openKey: string | null = null;
function closeMenus() {
  $$('.mb-menu').forEach(m => m.remove());
  $$('.mb-item').forEach(m => m.classList.remove('open'));
  openKey = null;
}
function openMenu(item: HTMLElement) {
  const key = item.getAttribute('data-menu')!;
  if (openKey === key) { closeMenus(); return; }
  closeMenus();
  const list = MENUS[key]; if (!list) return;
  const menu = document.createElement('div');
  menu.className = 'mb-menu';
  for (const it of list) {
    const b = document.createElement('button');
    b.innerHTML = `<span>${it.t}</span>${it.key ? `<small>${it.key}</small>` : ''}`;
    if (it.dim) b.style.opacity = '.45';
    b.addEventListener('click', () => {
      closeMenus();
      if (it.k) os(it.k);
    });
    menu.appendChild(b);
  }
  const app = $('#app') as HTMLElement;
  app.appendChild(menu);
  const r = item.getBoundingClientRect();
  menu.style.left = Math.min(r.left, window.innerWidth - 230) + 'px';
  item.classList.add('open');
  openKey = key;
}

export function initDesktop() {
  for (const win of $$('.win')) {
    makeDraggable(win);
    makeResizable(win);
    win.addEventListener('pointerdown', () => focusWin(win), true);
  }
  initSplitter();
  // 菜单栏窗口操作
  window.addEventListener('os-action', (e: any) => {
    const k = String(e.detail || '');
    const wins = $$('.win') as HTMLElement[];
    const focused = wins.find(w => w.classList.contains('focused')) || (document.getElementById('app-window') as HTMLElement);
    if (k === 'zoom-focus' && focused) toggleZoom(focused);
    else if (k === 'min-focus' && focused) { focused.classList.add('hidden'); }
    else if (k === 'close-focus' && focused) {
      focused.classList.add('hidden');
      const d = $(`.dock-item[data-open="${focused.id}"]`);
      if (d) d.classList.remove('running');
    }
    else if (k === 'show-all') wins.forEach(w => w.classList.remove('hidden'));
    else if (k === 'toggle-chat') {
      const c = document.getElementById('chat-window');
      if (c) {
        c.classList.toggle('hidden');
        const d = $('.dock-item[data-open="chat-window"]');
        if (d) (c.classList.contains('hidden') ? d.classList.remove('running') : d.classList.add('running'));
      }
    }
    else if (k.startsWith('win:')) {
      const w = document.getElementById(k.slice(4));
      if (w) { w.classList.remove('hidden'); focusWin(w); }
    }
  });
  // 红绿灯
  document.addEventListener('click', (e: Event) => {
    const t = e.target as HTMLElement;
    const b = t.closest('[data-win]') as HTMLElement | null;
    if (b) {
      const win = b.closest('.win') as HTMLElement;
      const act = b.getAttribute('data-win');
      if (act === 'close' || act === 'min') {
        win.classList.add('hidden');
        if (act === 'close') {
          const d = $(`.dock-item[data-open="${win.id}"]`);
          if (d) d.classList.remove('running');
        }
        const next = $$('.win').find(w => !w.classList.contains('hidden'));
        if (next) focusWin(next as HTMLElement);
      } else if (act === 'zoom') {
        toggleZoom(win);
      }
      return;
    }
    // Dock
    const d = t.closest('[data-open]') as HTMLElement | null;
    if (d) {
      const id = d.getAttribute('data-open')!;
      const win = document.getElementById(id);
      if (win && win.classList.contains('win')) {
        win.classList.remove('hidden');
        d.classList.add('running');
        focusWin(win);
      } else {
        bounce(d);
      }
      return;
    }
    // 菜单
    const mi = t.closest('.mb-item') as HTMLElement | null;
    if (mi) { openMenu(mi); return; }
    if (!t.closest('.mb-menu')) closeMenus();
  });
  syncDock();
}

/* ---------- 订单表分隔条:上下拖拽改高度 ---------- */
function initSplitter() {
  const sp = document.getElementById('blotter-split');
  const bl = document.getElementById('term-blotter');
  if (!sp || !bl) return;
  let sy = 0, sh = 0, dragging = false;
  (sp as HTMLElement).style.touchAction = 'none';
  sp.addEventListener('pointerdown', (e: PointerEvent) => {
    dragging = true; sy = e.clientY; sh = bl.getBoundingClientRect().height;
    sp.classList.add('active');
    try { sp.setPointerCapture(e.pointerId); } catch (err) { }
  });
  sp.addEventListener('pointermove', (e: PointerEvent) => {
    if (!dragging) return;
    const center = bl.parentElement;
    const maxH = (center ? center.clientHeight : 600) - 150;
    bl.style.height = clamp(sh - (e.clientY - sy), 110, Math.max(140, maxH)) + 'px';
  });
  const end = () => { dragging = false; sp.classList.remove('active'); };
  sp.addEventListener('pointerup', end);
  sp.addEventListener('pointercancel', end);
}

export function focusWindowById(id: string) {
  const win = document.getElementById(id);
  if (win && win.classList.contains('win')) {
    win.classList.remove('hidden');
    focusWin(win);
    const d = $(`.dock-item[data-open="${id}"]`);
    if (d) d.classList.add('running');
  }
}
