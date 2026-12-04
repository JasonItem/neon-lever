/* ============ 程序化霓虹美术:天际线 / 角色立绘 / 机械猫 / 道具图标 ============ */
import { clamp, lerp, vr } from './config';

export const PAL = {
  skin: '#F0D2C2', skinSh: '#D9A896', hair: '#DCE6F2', hairSh: '#96A9C4', hairIn: '#6E82A0',
  streak: '#00E5FF', eyeW: '#F4F8FF', iris: '#3B4C8C', irisLt: '#6FA0E8', pupil: '#101427',
  jacket: '#12162A', jacketLt: '#1D2340', trim: '#00E5FF', trim2: '#FF2E88', turt: '#232A44',
};

export interface FaceState {
  mood: string;
  blink: number;      // 0..1 关闭程度
  talk: number;       // 0..1 张嘴
  t: number;
  breath: number;
  glow: number;       // 觉醒等状态光
}

/* 情绪参数:eyeOpen, browTilt(+怒/-悲), browY, mouthCurve, mouthOpen, blush, tears, sweat, glowC */
const MOODS: Record<string, any> = {
  normal:    { eo: 1,   bt: 0,   by: 0,  mc: .12, mo: 0,  bl: .12, te: 0, sw: 0 },
  smug:      { eo: .85, bt: -.2, by: -2, mc: .5,  mo: 0,  bl: .18, te: 0, sw: 0 },
  determined:{ eo: .95, bt: .35, by: 1,  mc: .35, mo: .12, bl: .15, te: 0, sw: 0, glow: .25 },
  greedy:    { eo: .8,  bt: -.25, by: -1, mc: .8, mo: .5,  bl: .35, te: 0, sw: 0, glow: .3 },
  happy:     { eo: .9,  bt: -.3, by: -1, mc: .7,  mo: .25, bl: .3,  te: 0, sw: 0, glow: .2 },
  nervous:   { eo: .9,  bt: .25, by: 2,  mc: -.25, mo: .05, bl: .3, te: 0, sw: 1 },
  shock:     { eo: 1.15, bt: .5, by: -3, mc: -.4, mo: .55, bl: .1, te: .3, sw: 1 },
  despair:   { eo: .55, bt: .6,  by: 3,  mc: -.6,  mo: .1,  bl: .1, te: .7, sw: .5 },
  crying:    { eo: .5,  bt: .7,  by: 4,  mc: -.75, mo: .35, bl: .2, te: 1, sw: .4 },
  teary:     { eo: .8,  bt: .4,  by: 2,  mc: -.35, mo: .1,  bl: .25, te: .55, sw: .3 },
  calm:      { eo: .12, bt: -.1, by: 0,  mc: .2,  mo: 0,  bl: .1, te: 0, sw: 0 },
  panic:     { eo: 1.1, bt: .55, by: -1, mc: -.5,  mo: .5,  bl: .15, te: .45, sw: 1 },
  broken:    { eo: .45, bt: .55, by: 3,  mc: -.55, mo: .2,  bl: .05, te: .8, sw: .6 },
};

function ell(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number) {
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

/* ---------- 角色「零」立绘 ---------- */
export function drawGirl(c: CanvasRenderingContext2D, W: number, H: number, F: FaceState) {
  const m = MOODS[F.mood] || MOODS.normal;
  const t = F.t;
  const cx = W / 2, base = H * 1.02;               // 画到框外,半身构图
  const S = Math.min(W / 300, H / 320) * 1.28;      // 整体缩放
  const br = Math.sin(t * 1.7) * 2.2 + F.breath * 3;
  c.save();
  c.translate(cx, base + br);
  c.scale(S, S);
  c.translate(-150, -300);

  const eo = clamp(m.eo * (1 - F.blink), .04, 1.2);
  const OUT = '#2A2438';

  /* 背光晕 */
  const g0 = c.createRadialGradient(150, 150, 20, 150, 160, 190);
  g0.addColorStop(0, `rgba(0,229,255,${.10 + (m.glow || 0) * .25})`);
  g0.addColorStop(1, 'rgba(0,229,255,0)');
  c.fillStyle = g0; c.fillRect(-60, -40, 420, 420);

  /* ---- 头发后层(暗色轮廓) ---- */
  c.fillStyle = PAL.hairIn;
  ell(c, 150, 122, 78, 86); c.fill();
  // 后侧长发束
  for (const side of [-1, 1]) {
    c.beginPath();
    c.moveTo(150 + side * 74, 108);
    c.quadraticCurveTo(150 + side * 96, 190, 150 + side * 82, 262);
    c.lineTo(150 + side * 52, 250);
    c.quadraticCurveTo(150 + side * 68, 180, 150 + side * 58, 116);
    c.closePath(); c.fill();
  }

  /* ---- 颈 & 身体 ---- */
  c.fillStyle = PAL.skinSh;
  c.beginPath(); c.moveTo(128, 182); c.lineTo(172, 182); c.lineTo(177, 216); c.lineTo(123, 216); c.closePath(); c.fill();
  // 高领
  c.fillStyle = PAL.turt;
  c.beginPath(); c.moveTo(112, 210); c.quadraticCurveTo(150, 198, 188, 210); c.lineTo(193, 238);
  c.quadraticCurveTo(150, 226, 107, 238); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(0,229,255,.25)'; c.lineWidth = 1.4;
  c.beginPath(); c.moveTo(116, 216); c.quadraticCurveTo(150, 206, 184, 216); c.stroke();
  // 夹克
  c.fillStyle = PAL.jacket;
  c.beginPath();
  c.moveTo(42, 310); c.quadraticCurveTo(50, 240, 110, 226); c.quadraticCurveTo(150, 246, 190, 226);
  c.quadraticCurveTo(250, 240, 258, 310); c.closePath(); c.fill();
  c.fillStyle = PAL.jacketLt;
  c.beginPath();
  c.moveTo(110, 226); c.quadraticCurveTo(150, 246, 190, 226); c.lineTo(182, 310); c.lineTo(118, 310); c.closePath(); c.fill();
  // 青色电路光边
  c.strokeStyle = PAL.trim; c.lineWidth = 2.2; c.shadowColor = PAL.trim; c.shadowBlur = 8;
  c.beginPath(); c.moveTo(56, 306); c.quadraticCurveTo(64, 248, 112, 233); c.stroke();
  c.beginPath(); c.moveTo(244, 306); c.quadraticCurveTo(236, 248, 188, 233); c.stroke();
  c.beginPath(); c.moveTo(122, 242); c.lineTo(150, 254); c.lineTo(178, 242); c.stroke();
  c.beginPath(); c.moveTo(70, 268); c.lineTo(92, 268); c.lineTo(98, 284); c.stroke();
  c.shadowBlur = 0;
  // 领口 AR 眼镜(小)
  c.fillStyle = 'rgba(0,229,255,.22)'; c.strokeStyle = PAL.trim; c.lineWidth = 1.4;
  c.beginPath(); c.roundRect ? c.roundRect(126, 264, 20, 11, 4) : c.rect(126, 264, 20, 11); c.fill(); c.stroke();
  c.beginPath(); c.roundRect ? c.roundRect(154, 264, 20, 11, 4) : c.rect(154, 264, 20, 11); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(146, 269); c.lineTo(154, 269); c.stroke();

  /* ---- 脸 ---- */
  // 耳
  c.fillStyle = PAL.skinSh;
  ell(c, 92, 142, 9, 15); c.fill(); ell(c, 208, 142, 9, 15); c.fill();
  c.fillStyle = PAL.skin;
  ell(c, 150, 138, 57, 62); c.fill();
  // 下巴尖一点
  c.beginPath(); c.moveTo(150, 196); c.quadraticCurveTo(128, 190, 116, 168);
  c.quadraticCurveTo(150, 204, 184, 168); c.quadraticCurveTo(172, 190, 150, 196); c.closePath(); c.fill();
  // 脸颊阴影
  c.fillStyle = 'rgba(196,128,112,.14)';
  c.beginPath(); c.ellipse(150, 172, 52, 26, 0, 0, Math.PI * 2); c.fill();
  // 腮红
  if (m.bl) {
    c.fillStyle = `rgba(255,46,136,${m.bl * .38})`;
    ell(c, 114, 158, 15, 8); c.fill(); ell(c, 186, 158, 15, 8); c.fill();
    c.fillStyle = `rgba(255,46,136,${m.bl * .16})`;
    ell(c, 150, 162, 30, 14); c.fill();
  }

  /* ---- 眼睛 ---- */
  const eyeY = 141;
  for (const side of [-1, 1]) {
    const ex = 150 + side * 25;
    c.save();
    c.translate(ex, eyeY + (m.by || 0) * .6);
    // 眼白
    c.fillStyle = PAL.eyeW;
    c.beginPath(); c.ellipse(0, 0, 15, 11 * eo + 1.2, 0, 0, Math.PI * 2); c.fill();
    const iy = (m.bt || 0) * 1.4;
    c.save();
    c.beginPath(); c.ellipse(0, 0, 15, 11 * eo + 1.2, 0, 0, Math.PI * 2); c.clip();
    const gr = c.createRadialGradient(0, iy, 1, 0, iy, 10);
    gr.addColorStop(0, PAL.irisLt); gr.addColorStop(1, PAL.iris);
    c.fillStyle = gr; ell(c, 0, iy, 8.4, 8.4 * eo + .8); c.fill();
    c.fillStyle = PAL.pupil; ell(c, 0, iy, 3.6, 3.6 * eo + .6); c.fill();
    c.fillStyle = 'rgba(255,255,255,.95)'; ell(c, -3.2, iy - 3.4, 2.6, 2.6); c.fill();
    c.fillStyle = 'rgba(0,229,255,.75)'; ell(c, 3.4, iy + 3, 1.5, 1.5); c.fill();
    c.restore();
    // 上眼线(粗,带睫毛)
    c.strokeStyle = '#1A1226'; c.lineWidth = 3.6; c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-16, -2);
    c.quadraticCurveTo(0, -13 * eo - 3, 16, -2.5);
    c.stroke();
    c.lineWidth = 2.6;
    c.beginPath(); c.moveTo(-15, -3); c.lineTo(-21, -9); c.stroke();
    c.beginPath(); c.moveTo(13, -5); c.lineTo(18, -11); c.stroke();
    // 下眼睑
    c.strokeStyle = 'rgba(90,60,90,.5)'; c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(-11, 9 * eo + 1); c.quadraticCurveTo(0, 11 * eo + 2, 11, 8 * eo + 1); c.stroke();
    // 眉毛
    c.strokeStyle = '#3A3048'; c.lineWidth = 3.2; c.lineCap = 'round';
    c.beginPath();
    const bt = (m.bt || 0) * side;
    c.moveTo(-14, -21 + (m.by || 0));
    c.quadraticCurveTo(0, -26 + (m.by || 0) + bt * 4, 14, -20 + (m.by || 0) - bt * 5);
    c.stroke();
    c.restore();
  }

  /* ---- 鼻 & 嘴 ---- */
  c.strokeStyle = 'rgba(160,92,80,.5)'; c.lineWidth = 2; c.lineCap = 'round';
  c.beginPath(); c.moveTo(151, 156); c.lineTo(147, 165); c.lineTo(152, 166); c.stroke();
  const mw = 11 + (m.mo + (F.talk || 0) * .5) * 7, mh = (m.mo + (F.talk || 0) * .55) * 10 + Math.abs(m.mc) * 2;
  // 唇线
  c.strokeStyle = '#8E3A4E'; c.lineWidth = 2.4;
  c.beginPath();
  c.moveTo(150 - mw, 180 - m.mc * 3);
  c.quadraticCurveTo(150, 180 + mh * 1.5 - m.mc * 6, 150 + mw, 180 - m.mc * 3);
  c.stroke();
  if (m.mo > .12 || m.mc < -.3 || (F.talk || 0) > .3) {
    c.fillStyle = '#8E3A4E';
    c.beginPath();
    c.moveTo(150 - mw, 180 - m.mc * 3);
    c.quadraticCurveTo(150, 180 + mh * 1.7 - m.mc * 6, 150 + mw, 180 - m.mc * 3);
    c.quadraticCurveTo(150, 180 + (m.mo > 0 ? -1 : 3) - m.mc * 2, 150 - mw, 180 - m.mc * 3);
    c.closePath(); c.fill();
    if (m.mo > .2) {
      c.fillStyle = '#E88898';
      ell(c, 150, 182 + mh * .55, mw * .5, mh * .4); c.fill();
    }
  }

  /* ---- 刘海(露出眉眼,末端在眼上方) ---- */
  c.fillStyle = PAL.hair;
  c.beginPath();
  c.moveTo(86, 116);
  c.quadraticCurveTo(80, 62, 150, 54);
  c.quadraticCurveTo(220, 62, 214, 116);
  c.quadraticCurveTo(206, 100, 198, 92);
  c.lineTo(192, 116); c.quadraticCurveTo(182, 96, 170, 88);
  c.lineTo(164, 114); c.quadraticCurveTo(152, 92, 140, 88);
  c.lineTo(134, 114); c.quadraticCurveTo(122, 96, 112, 92);
  c.lineTo(104, 112); c.quadraticCurveTo(92, 102, 86, 116);
  c.closePath(); c.fill();
  // 刘海内侧阴影
  c.fillStyle = 'rgba(110,130,160,.28)';
  c.beginPath();
  c.moveTo(88, 112); c.quadraticCurveTo(150, 96, 212, 112);
  c.quadraticCurveTo(150, 108, 88, 112); c.closePath(); c.fill();
  // 高光
  c.fillStyle = 'rgba(255,255,255,.55)';
  c.beginPath(); c.moveTo(112, 74); c.quadraticCurveTo(150, 60, 190, 74);
  c.quadraticCurveTo(150, 68, 112, 74); c.closePath(); c.fill();
  // 刘海描边
  c.strokeStyle = OUT; c.lineWidth = 1.6; c.globalAlpha = .35;
  c.beginPath(); c.moveTo(86, 116); c.quadraticCurveTo(80, 62, 150, 54); c.quadraticCurveTo(220, 62, 214, 116); c.stroke();
  c.globalAlpha = 1;

  /* ---- 侧发束 + 青色挑染 ---- */
  for (const side of [-1, 1]) {
    c.fillStyle = PAL.hair;
    c.beginPath();
    c.moveTo(150 + side * 62, 108);
    c.quadraticCurveTo(150 + side * 84, 168, 150 + side * 68, 234);
    c.lineTo(150 + side * 44, 222);
    c.quadraticCurveTo(150 + side * 56, 164, 150 + side * 48, 112);
    c.closePath(); c.fill();
    c.strokeStyle = OUT; c.lineWidth = 1.4; c.globalAlpha = .3;
    c.stroke(); c.globalAlpha = 1;
  }
  // 挑染(左侧)
  const sg = c.createLinearGradient(84, 110, 100, 232);
  sg.addColorStop(0, PAL.streak); sg.addColorStop(1, 'rgba(0,229,255,.3)');
  c.fillStyle = sg; c.shadowColor = PAL.streak; c.shadowBlur = 10;
  c.beginPath();
  c.moveTo(90, 112); c.quadraticCurveTo(76, 172, 92, 226); c.lineTo(102, 220);
  c.quadraticCurveTo(90, 170, 100, 114); c.closePath(); c.fill();
  c.shadowBlur = 0;

  /* ---- 呆毛(会被割!) ---- */
  c.strokeStyle = PAL.hair; c.lineWidth = 7; c.lineCap = 'round';
  c.beginPath();
  const sway = Math.sin(t * 2.1) * 6;
  c.moveTo(158, 58); c.quadraticCurveTo(176 + sway, 28, 202 + sway * 1.4, 20 + Math.sin(t * 3.3) * 4);
  c.stroke();
  c.strokeStyle = 'rgba(110,130,160,.5)'; c.lineWidth = 2;
  c.beginPath();
  c.moveTo(158, 58); c.quadraticCurveTo(176 + sway, 28, 202 + sway * 1.4, 20 + Math.sin(t * 3.3) * 4);
  c.stroke();

  /* ---- 泪 / 汗 ---- */
  if (m.te > 0) {
    c.fillStyle = `rgba(120,210,255,${.55 * m.te})`;
    for (const side of [-1, 1]) {
      const ex = 150 + side * 25;
      ell(c, ex, eyeY + 13 + m.te * 4, 5, 8 * m.te + 2); c.fill();
      if (m.te > .7) { ell(c, ex + side * 3, eyeY + 28, 3, 5); c.fill(); }
    }
  }
  if (m.sw > 0) {
    c.fillStyle = `rgba(120,210,255,${.6 * m.sw})`;
    const o = (t * 40) % 26;
    ell(c, 202, 116 + o * .8, 3.4, 5.4); c.fill();
    ell(c, 98, 128 + ((o + 13) % 26) * .7, 2.6, 4.2); c.fill();
  }

  /* ---- 霓虹轮廓光 ---- */
  c.lineWidth = 3.2; c.globalAlpha = .5;
  c.strokeStyle = PAL.trim;
  c.beginPath(); c.moveTo(94, 82); c.quadraticCurveTo(80, 130, 90, 188); c.stroke();
  c.strokeStyle = PAL.trim2;
  c.beginPath(); c.moveTo(206, 82); c.quadraticCurveTo(220, 130, 210, 188); c.stroke();
  c.globalAlpha = 1;

  /* 觉醒辉光 */
  if (F.glow > 0) {
    c.globalCompositeOperation = 'lighter';
    const gg = c.createRadialGradient(150, 140, 20, 150, 140, 160);
    gg.addColorStop(0, `rgba(84,255,159,${.16 * F.glow})`); gg.addColorStop(1, 'rgba(84,255,159,0)');
    c.fillStyle = gg; c.fillRect(-60, -40, 420, 420);
    c.globalCompositeOperation = 'source-over';
  }
  c.restore();
}

/* ---------- 机械猫「比特」 ---------- */
export function drawCat(c: CanvasRenderingContext2D, x: number, y: number, s: number, t: number, mood: 'sit' | 'walk' | 'pounce' = 'sit') {
  c.save();
  c.translate(x, y); c.scale(s, s);
  const bob = mood === 'walk' ? Math.abs(Math.sin(t * 7)) * -5 : Math.sin(t * 2) * 2;
  c.translate(0, bob);
  const metal = '#151B2E', edge = '#00E5FF';
  c.shadowColor = edge; c.shadowBlur = 12;
  // 尾巴
  c.strokeStyle = metal; c.lineWidth = 8; c.lineCap = 'round';
  c.beginPath(); c.moveTo(26, -6);
  c.quadraticCurveTo(52, -14 + Math.sin(t * 2.5) * 8, 46, -38 + Math.sin(t * 2.5) * 6);
  c.stroke();
  c.strokeStyle = edge; c.lineWidth = 1.6;
  c.beginPath(); c.moveTo(26, -6);
  c.quadraticCurveTo(52, -14 + Math.sin(t * 2.5) * 8, 46, -38 + Math.sin(t * 2.5) * 6);
  c.stroke();
  // 身体
  c.fillStyle = metal;
  c.beginPath(); c.ellipse(0, -18, 26, 20, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = edge; c.lineWidth = 1.6; c.stroke();
  // 头
  c.fillStyle = metal;
  c.beginPath(); c.arc(-22, -40, 17, 0, Math.PI * 2); c.fill(); c.stroke();
  // 耳
  c.beginPath(); c.moveTo(-35, -50); c.lineTo(-31, -64); c.lineTo(-22, -53); c.closePath(); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(-14, -52); c.lineTo(-9, -63); c.lineTo(-5, -48); c.closePath(); c.fill(); c.stroke();
  // 眼睛
  const blink = (Math.sin(t * 1.3) > .96) ? .12 : 1;
  c.fillStyle = edge; c.shadowBlur = 16;
  ell(c, -29, -42, 3.4, 5 * blink); c.fill();
  ell(c, -15, -42, 3.4, 5 * blink); c.fill();
  // 身体霓虹纹
  c.shadowBlur = 8;
  c.beginPath(); c.moveTo(-12, -18); c.lineTo(12, -18); c.stroke();
  c.beginPath(); c.arc(0, -18, 7, 0, Math.PI * 2); c.stroke();
  // 腿
  c.shadowBlur = 0;
  c.fillStyle = metal;
  const legs = mood === 'walk' ? [Math.sin(t * 7) * 6, -Math.sin(t * 7) * 6, -Math.sin(t * 7) * 6, Math.sin(t * 7) * 6] : [0, 0, 0, 0];
  [[-16, legs[0]], [-6, legs[1]], [8, legs[2]], [18, legs[3]]].forEach(([lx, off], i) => {
    c.beginPath(); c.roundRect ? c.roundRect(lx as number - 4, -6 + (off as number), 8, 12, 3) : c.rect(lx as number - 4, -6 + (off as number), 8, 12); c.fill();
  });
  c.restore();
}

/* ---------- 霓虹天际线背景 ---------- */
interface Building { x: number; w: number; h: number; hue: string; seed: number; }
let SKY_CACHE: { cv: HTMLCanvasElement; w: number; h: number } | null = null;
export function drawSky(cv: HTMLCanvasElement, W: number, H: number, t: number) {
  const c = cv.getContext('2d')!;
  // 夜空渐变
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#05060D'); g.addColorStop(.55, '#0A0F22'); g.addColorStop(1, '#101A33');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  // 远景霓虹雾
  const fog = c.createRadialGradient(W * .5, H * .62, 10, W * .5, H * .62, W * .75);
  fog.addColorStop(0, 'rgba(255,46,136,.12)'); fog.addColorStop(.5, 'rgba(0,229,255,.07)'); fog.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = fog; c.fillRect(0, 0, W, H);
  // 楼群(确定性伪随机,重绘稳定)
  const rndB = (i: number, k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
  const n = 26;
  for (let i = 0; i < n; i++) {
    const bw = W / n * (1 + rndB(i, 1) * 1.2);
    const bx = (i / n) * W + rndB(i, 2) * 20 - 10;
    const bh = H * (.18 + rndB(i, 3) * .5);
    const by = H - bh;
    c.fillStyle = i % 3 === 0 ? '#0B1122' : '#0D1428';
    c.fillRect(bx, by, bw, bh);
    // 霓虹窗
    const cols = Math.max(2, Math.floor(bw / 14)), rows = Math.max(3, Math.floor(bh / 18));
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
      const lit = rndB(i * 31 + r, q * 7 + 3);
      if (lit < .42) continue;
      const fl = .55 + .45 * Math.sin(t * (1 + lit * 3) + lit * 20);
      const warm = rndB(i + r, q) > .78;
      c.fillStyle = warm ? `rgba(255,46,136,${.16 + .3 * fl})` : `rgba(0,229,255,${.13 + .32 * fl})`;
      c.fillRect(bx + 4 + q * 14, by + 6 + r * 18, 7, 10);
    }
    // 楼顶招牌
    if (rndB(i, 9) > .62) {
      const sy = by + 12, col = rndB(i, 5) > .5 ? '#FF2E88' : '#00E5FF';
      c.fillStyle = col; c.globalAlpha = .5 + .5 * Math.sin(t * 2 + i); c.shadowColor = col; c.shadowBlur = 14;
      c.fillRect(bx + bw * .2, sy, bw * .6, 5);
      c.globalAlpha = 1; c.shadowBlur = 0;
    }
  }
  // 地平线光
  const hz = c.createLinearGradient(0, H * .82, 0, H);
  hz.addColorStop(0, 'rgba(0,229,255,0)'); hz.addColorStop(1, 'rgba(0,229,255,.14)');
  c.fillStyle = hz; c.fillRect(0, H * .82, W, H * .18);
}

/* ---------- 道具图标(入金面板) ---------- */
export function drawItemIcon(c: CanvasRenderingContext2D, kind: string, x: number, y: number, s: number) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.lineWidth = 3; c.lineJoin = 'round';
  const cy = '#00E5FF', mg = '#FF2E88', gd = '#FFD21A';
  if (kind === 'guitar') {
    c.strokeStyle = mg; c.fillStyle = 'rgba(255,46,136,.18)';
    c.beginPath(); c.moveTo(-18, 22); c.quadraticCurveTo(-30, 4, -16, -10); c.lineTo(10, -26);
    c.lineTo(18, -16); c.lineTo(-6, 2); c.quadraticCurveTo(2, 16, 12, 24); c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = gd; c.beginPath(); c.moveTo(10, -26); c.lineTo(24, -38); c.stroke();
  } else if (kind === 'figure') {
    c.strokeStyle = cy; c.fillStyle = 'rgba(0,229,255,.16)';
    c.beginPath(); c.arc(0, -14, 11, 0, Math.PI * 2); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(-12, 22); c.lineTo(-8, -2); c.lineTo(8, -2); c.lineTo(12, 22); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = gd; c.fillRect(-14, 22, 28, 5);
  } else if (kind === 'console') {
    c.strokeStyle = cy; c.fillStyle = 'rgba(0,229,255,.14)';
    c.beginPath(); c.roundRect ? c.roundRect(-24, -12, 48, 22, 6) : c.rect(-24, -12, 48, 22); c.fill(); c.stroke();
    c.fillStyle = mg; c.fillRect(-18, -4, 10, 4); c.fillRect(-4, -8, 4, 12);
    c.strokeStyle = cy; c.beginPath(); c.roundRect ? c.roundRect(-10, 16, 20, 12, 5) : c.rect(-10, 16, 20, 12); c.stroke();
  } else {
    c.strokeStyle = cy; c.fillStyle = 'rgba(0,229,255,.12)';
    c.beginPath(); c.roundRect ? c.roundRect(-24, -18, 48, 30, 4) : c.rect(-24, -18, 48, 30); c.fill(); c.stroke();
    c.fillStyle = 'rgba(0,229,255,.35)'; c.fillRect(-19, -13, 38, 20);
    c.beginPath(); c.moveTo(-8, 18); c.lineTo(8, 18); c.stroke();
  }
  c.restore();
}

/* ---------- 桌面壁纸:可切换主题(流体渐变 + 情绪光晕) ---------- */
export const WALL = { theme: 'fluid' as string, img: '' as string, credit: '' as string };

/* ---------- Bing 每日壁纸(运行时拉最新,此列表为离线兜底) ---------- */
export type BingWall = { u: string; t: string; c: string };
export const BING_LIST: BingWall[] = [
  { u: 'https://www.bing.com/th?id=OHR.CheetahLove_ZH-CN3674247757_1920x1080.jpg', t: '让野外的斑点身影长存', c: '雌猎豹与幼崽,肯尼亚 (© Andy Rouse/Nature Picture Library)' },
  { u: 'https://www.bing.com/th?id=OHR.FicasBenghalensis_ZH-CN3012138144_1920x1080.jpg', t: '扎根历史', c: '孟加拉榕,印度 (© Vincent Grafhorst/Minden Pictures)' },
  { u: 'https://www.bing.com/th?id=OHR.ValettaSunrise_ZH-CN2806828520_1920x1080.jpg', t: '瓦莱塔的黎明', c: '马耳他 (© RudyBalasko/Getty Images)' },
  { u: 'https://www.bing.com/th?id=OHR.EmperorAntarctica_ZH-CN2597241765_1920x1080.jpg', t: '帝企鹅的家园', c: '南极洲 (© Stefan Christmann/Nature Picture Library)' },
  { u: 'https://www.bing.com/th?id=OHR.QuiraingSkye_ZH-CN0793055710_1920x1080.jpg', t: '滑移中的斯凯岛', c: '苏格兰 (© Matt Anderson Photography/Getty Images)' },
  { u: 'https://www.bing.com/th?id=OHR.SommaroyBridge_ZH-CN0060105443_1920x1080.jpg', t: '掠过海面', c: '挪威索马若伊大桥 (© Roberto Moiola/Sysaworld/Getty Images)' },
  { u: 'https://www.bing.com/th?id=OHR.VltavaPrague_ZH-CN9898139716_1920x1080.jpg', t: '跨越时光的桥梁', c: '布拉格与伏尔塔瓦河 (© Lara_Uhryn/Getty Images)' },
  { u: 'https://www.bing.com/th?id=OHR.FaceCanyon_ZH-CN9505064248_1920x1080.jpg', t: '灰金交织的峡谷', c: '鲍威尔湖脸峡谷,美国 (© Jeff Foott/Minden)' },
];

const wallImgCache = new Map<string, HTMLImageElement>();
function wallImage(url: string, fallback?: string): HTMLImageElement | null {
  let im = wallImgCache.get(url);
  if (!im) {
    im = new Image();
    if (fallback) {
      im.onerror = () => {
        if (fallback && im && im.src !== fallback) { wallImgCache.delete(url); im.src = fallback; }
      };
    }
    im.src = url;
    wallImgCache.set(url, im);
  }
  return im.complete && im.naturalWidth > 0 ? im : null;
}

/* 拉最新 8 天 Bing 每日图片(失败用兜底);done 回调收到可用数量 */
export function refreshBing(done?: (n: number) => void): void {
  let n = 0;
  const jobs: Promise<void>[] = [];
  for (let i = 0; i < BING_LIST.length; i++) {
    const idx = i;
    jobs.push(
      fetch('https://bing.biturl.top/?resolution=1920&format=json&index=' + idx)
        .then((r) => r.json())
        .then((j: any) => {
          if (j && j.url) {
            BING_LIST[idx] = { u: j.url, t: BING_LIST[idx].t, c: j.copyright || BING_LIST[idx].c };
            n++;
          }
        })
        .catch(() => { })
    );
  }
  Promise.all(jobs).then(() => { if (done) done(n); });
}

/* 应用第 i 张 Bing 壁纸,返回标题(用于提示) */
export function setBingWall(i: number): string {
  const idx = ((i % BING_LIST.length) + BING_LIST.length) % BING_LIST.length;
  const b = BING_LIST[idx] || BING_LIST[0];
  WALL.theme = 'bing';
  // 图片加载:先走「每日图片」重定向(始终是当天/该序号的最新图),失败回退内置图
  WALL.img = 'https://bing.biturl.top/?resolution=1920&format=image&index=' + idx;
  WALL.credit = b.c;
  wallImage(WALL.img, b.u);
  return b.t;
}
const WALL_THEMES: Record<string, [string, string, string, [number, number, number, string][]]> = {
  fluid: ['#4C6FE0', '#7B5FD0', '#2FA6D8', [
    [.22, .28, .58, 'rgba(96,140,240,.6)'], [.8, .2, .52, 'rgba(196,120,222,.5)'],
    [.62, .8, .66, 'rgba(64,190,222,.55)'], [.12, .85, .52, 'rgba(255,160,130,.4)'], [.5, .5, .4, 'rgba(140,170,255,.35)'],
  ]],
  dawn: ['#FF9A5C', '#FF6F91', '#7B5FD0', [
    [.2, .25, .55, 'rgba(255,180,90,.55)'], [.82, .3, .5, 'rgba(255,110,145,.5)'],
    [.55, .85, .6, 'rgba(180,120,230,.45)'], [.15, .8, .5, 'rgba(255,210,140,.4)'],
  ]],
  ocean: ['#0E4C6E', '#11799E', '#0B2E4F', [
    [.25, .3, .55, 'rgba(20,150,190,.5)'], [.78, .25, .5, 'rgba(30,110,180,.5)'],
    [.6, .82, .62, 'rgba(20,190,200,.4)'], [.1, .85, .5, 'rgba(10,60,110,.5)'],
  ]],
  night: ['#101528', '#232C55', '#0A0D1C', [
    [.25, .28, .55, 'rgba(50,70,140,.5)'], [.8, .22, .5, 'rgba(90,60,150,.45)'],
    [.6, .82, .6, 'rgba(30,50,110,.5)'], [.15, .85, .5, 'rgba(60,40,110,.4)'],
  ]],
  mono: ['#6A4FD8', '#4A38B8', '#2B1F70', [
    [.3, .3, .6, 'rgba(130,100,240,.5)'], [.78, .7, .55, 'rgba(80,60,190,.5)'], [.5, .1, .5, 'rgba(150,120,255,.35)'],
  ]],
};

export function drawRoom(cv: HTMLCanvasElement, W: number, H: number, t: number, glow: string, intensity: number) {
  const c = cv.getContext('2d')!;
  const th = WALL_THEMES[WALL.theme] || WALL_THEMES.fluid;
  const im = WALL.img ? wallImage(WALL.img) : null;
  if (im) {
    const ir = im.naturalWidth / im.naturalHeight, cr = W / H;
    let dw = W, dh = H;
    if (ir > cr) { dw = H * ir; } else { dh = W / ir; }
    c.drawImage(im, (W - dw) / 2, (H - dh) / 2, dw, dh);
    c.fillStyle = 'rgba(8,10,18,.16)'; c.fillRect(0, 0, W, H);
  } else {
    const [c1, c2, c3, blobs] = th;
    const g = c.createLinearGradient(0, 0, W * .35, H);
    g.addColorStop(0, c1); g.addColorStop(.5, c2); g.addColorStop(1, c3);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (const [bx, by, br, col] of blobs) {
      const x = W * bx + Math.sin(t * .12 + bx * 9) * W * .015;
      const y = H * by + Math.cos(t * .1 + by * 7) * H * .02;
      const rg = c.createRadialGradient(x, y, 0, x, y, Math.max(W, H) * br * .6);
      rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = rg; c.fillRect(0, 0, W, H);
    }
  }
  // 情绪光晕(盈亏/危险驱动,叠加在壁纸上)
  const a = clamp(intensity, 0, 1);
  const pulse = .82 + .18 * Math.sin(t * 2.2);
  const rg2 = c.createRadialGradient(W * .5, H * .42, 30, W * .5, H * .42, Math.max(W, H) * .8);
  rg2.addColorStop(0, hexA(glow, .12 * a * pulse));
  rg2.addColorStop(.6, hexA(glow, .04 * a));
  rg2.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = rg2; c.fillRect(0, 0, W, H);
}
function hexA(hex: string, a: number) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map(x => x + x).join('') : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
