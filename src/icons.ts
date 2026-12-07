/* ============ 开源图标库(lucide)统一封装 ============ */
import {
  createIcons, Cat, Volume2, VolumeX, CircleHelp, ArrowLeftRight, Zap, FastForward,
  Pause, Play, Folder, LayoutGrid, CandlestickChart, MessageCircle, MessageSquare,
  CalendarDays, StickyNote, Terminal, Settings, Trash2, Users, Star, Newspaper,
  Search, Phone, MoreHorizontal, Smile, Scissors, Mic, Wallet, CreditCard, Undo2,
  Sun, Waves, CloudFog, Wind, Tornado, Drama, Paperclip, FolderOpen, Heart, Moon,
  Guitar, Gamepad2, Monitor, Sparkles, Signal, Wifi, BatteryFull, ChevronRight, ChevronLeft, Check, Image,
} from 'lucide';

export const ICONS = {
  Cat, Volume2, VolumeX, CircleHelp, ArrowLeftRight, Zap, FastForward,
  Pause, Play, Folder, LayoutGrid, CandlestickChart, MessageCircle, MessageSquare,
  CalendarDays, StickyNote, Terminal, Settings, Trash2, Users, Star, Newspaper,
  Search, Phone, MoreHorizontal, Smile, Scissors, Mic, Wallet, CreditCard, Undo2,
  Sun, Waves, CloudFog, Wind, Tornado, Drama, Paperclip, FolderOpen, Heart, Moon,
  Guitar, Gamepad2, Monitor, Sparkles, Signal, Wifi, BatteryFull, ChevronRight, ChevronLeft, Check, Image,
};

/** 把 <i data-lucide="xxx"> 渲染为 lucide 图标(可重复调用,动态内容安全) */
export function renderIcons() {
  try {
    createIcons({
      icons: ICONS as any,
      attrs: { width: 16, height: 16, 'stroke-width': 2, 'aria-hidden': 'true' },
    });
  } catch (e) { }
}

/** 生成一个图标 <i> 元素 */
export function icon(name: string, cls = ''): HTMLElement {
  const i = document.createElement('i');
  i.setAttribute('data-lucide', name);
  if (cls) i.className = cls;
  return i;
}

/** 直接替换某元素内的内容为图标 */
export function setIcon(el: any, name: string) {
  if (!el) return;
  el.innerHTML = '';
  el.appendChild(icon(name));
  renderIcons();
}
