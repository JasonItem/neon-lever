import { boot } from './game';
import { auInit, SND } from './audio';

boot();

// 首次交互后启动音频(浏览器自动播放策略)
const kick = () => {
  if (SND.sound) auInit();
  window.removeEventListener('pointerdown', kick);
  window.removeEventListener('keydown', kick);
};
window.addEventListener('pointerdown', kick);
window.addEventListener('keydown', kick);
