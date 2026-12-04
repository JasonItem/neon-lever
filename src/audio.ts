/* ============ 程序化音频:合成音效 + 步进音序器配乐 ============ */
import { clamp } from './config';

interface AUState {
  ctx: AudioContext | null; master: GainNode | null; sfx: GainNode | null; mus: GainNode | null;
  lp: BiquadFilterNode | null; comp: DynamicsCompressorNode | null; nb: AudioBuffer | null;
  buses: Record<string, GainNode>; tense: GainNode | null;
  cur: string; song: string | null; next: number; step: number; tens: number;
}
export const AU: AUState = {
  ctx: null, master: null, sfx: null, mus: null, lp: null, comp: null, nb: null,
  buses: {}, tense: null, cur: 'a', song: null, next: 0, step: 0, tens: 0,
};

export const SND = { sound: true, music: true, sfx: true };

export function auInit() {
  if (!SND.sound) return;
  try {
    if (!AU.ctx) {
      const AC: typeof AudioContext = (window as any).AudioContext || (window as any).webkitAudioContext;
      if (!AC) return;
      const A = AU.ctx = new AC();
      AU.master = A.createGain(); AU.master.gain.value = .55; AU.master.connect(A.destination);
      AU.sfx = A.createGain(); AU.sfx.gain.value = SND.sfx ? 1 : 0; AU.sfx.connect(AU.master);
      AU.comp = A.createDynamicsCompressor(); AU.comp.threshold.value = -22; AU.comp.ratio.value = 3; AU.comp.connect(AU.master);
      AU.lp = A.createBiquadFilter(); AU.lp.type = 'lowpass'; AU.lp.frequency.value = 16000; AU.lp.Q.value = .5; AU.lp.connect(AU.comp);
      AU.mus = A.createGain(); AU.mus.gain.value = 0; AU.mus.connect(AU.lp);
      for (const k of ['a', 'b']) { const b = A.createGain(); b.gain.value = 0; b.connect(AU.mus); AU.buses[k] = b; }
      AU.tense = A.createGain(); AU.tense.gain.value = 0; AU.tense.connect(AU.mus);
      const len = A.sampleRate; AU.nb = A.createBuffer(1, len, A.sampleRate);
      const ch = AU.nb.getChannelData(0); for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
    }
    if (AU.ctx.state === 'suspended') AU.ctx.resume();
  } catch (e) { AU.ctx = null; }
}

function tone(f: number, d: number, type: OscillatorType = 'sine', v = .2, delay = 0, f2: number | null = null, dest: GainNode | null = null) {
  const A = AU.ctx; if (!A || !SND.sound || (!dest && !SND.sfx)) return;
  try {
    const t = A.currentTime + delay, o = A.createOscillator(), g = A.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g); g.connect(dest || AU.sfx!); o.start(t); o.stop(t + d + .05);
  } catch (e) { }
}
function noise(d: number, v = .3, delay = 0, fc = 2000, q = 1, type: BiquadFilterType = 'bandpass', dest: GainNode | null = null) {
  const A = AU.ctx; if (!A || !SND.sound || !AU.nb || (!dest && !SND.sfx)) return;
  try {
    const t = A.currentTime + delay, src = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain();
    src.buffer = AU.nb; f.type = type; f.frequency.value = fc; f.Q.value = q;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    src.connect(f); f.connect(g); g.connect(dest || AU.sfx!); src.start(t, Math.random() * .5); src.stop(t + d + .05);
  } catch (e) { }
}

export const SFX = {
  tap() { tone(1180, .03, 'triangle', .035); },
  nope() { tone(120, .12, 'square', .05, 0, 80); noise(.06, .08, 0, 400, .8, 'lowpass'); },
  stamp() { tone(90, .16, 'sine', .4, 0, 50); noise(.08, .18, 0, 900, .7, 'lowpass'); tone(1400, .05, 'triangle', .04, .05); },
  shatter() { noise(.35, .3, 0, 5200, .9, 'highpass'); for (let i = 0; i < 5; i++) tone(1800 + i * 420, .06, 'triangle', .03, i * .025); },
  click() { tone(660, .05, 'square', .05); },
  open(d: number) { tone(d > 0 ? 520 : 440, .07, 'square', .08); tone(d > 0 ? 780 : 330, .09, 'square', .07, .06); },
  win(r: number) { const n = r > 1 ? 7 : 4; for (let i = 0; i < n; i++) tone(880 * [1, 1.26, 1.5, 2][i % 4] * (i >= 4 ? 2 : 1), .14, 'triangle', .12, i * .06); },
  lose() { tone(330, .4, 'sawtooth', .08, 0, 130); },
  coin() { tone(1320, .08, 'square', .06); tone(1760, .14, 'square', .05, .05); },
  liq() { noise(.7, .55, 0, 3200, .7); noise(.3, .4, .02, 7000, 1.2, 'highpass'); tone(90, .8, 'sine', .55, 0, 38); tone(62, 1, 'triangle', .3, .05, 30); },
  crash() { tone(150, .7, 'sawtooth', .16, 0, 50); noise(.6, .25, 0, 600, .8, 'lowpass'); },
  news() { tone(988, .14, 'sine', .12); tone(1319, .2, 'sine', .12, .12); },
  alarm() { tone(1046, .09, 'square', .05); tone(784, .09, 'square', .05, .11); },
  beat(v: number) { tone(64, .14, 'sine', .5 * v + .1, 0, 40); tone(56, .12, 'sine', .35 * v + .08, .17, 36); },
  awaken() { tone(220, 1, 'sawtooth', .07, 0, 1760); for (let i = 0; i < 5; i++) tone(1568 + i * 220, .22, 'triangle', .05, .55 + i * .05); },
  wail() { tone(700, .7, 'sawtooth', .08, 0, 260); tone(650, .7, 'square', .045, .06, 240); noise(.4, .2, 0, 900, .7, 'lowpass'); },
  urge() { tone(196, .25, 'square', .07); tone(185, .3, 'square', .07, .25); },
  breath() { noise(.9, .14, 0, 700, .5, 'lowpass'); },
  ready() { tone(784, .1, 'triangle', .1); tone(1175, .18, 'triangle', .1, .09); },
  err() { tone(150, .16, 'square', .06); },
  cat() { tone(900, .16, 'triangle', .08, 0, 1300); tone(1300, .22, 'triangle', .06, .14, 760); },
  streak(n: number) { for (let i = 0; i < Math.min(6, n + 1); i++) tone(660 * Math.pow(1.122, i), .09, 'square', .06, i * .055); },
  sting() { tone(523, .18, 'triangle', .09); tone(494, .2, 'triangle', .08, .16); tone(311, .55, 'sawtooth', .06, .34, 220); },
  purr() { noise(.45, .1, 0, 190, .8, 'lowpass'); noise(.45, .08, .5, 170, .8, 'lowpass'); tone(1200, .12, 'triangle', .04, .1, 1500); },
  glitch() { for (let i = 0; i < 6; i++) noise(.03, .12, i * .02, 2000 + Math.random() * 5000, 2, 'bandpass'); tone(180, .08, 'square', .05, 0, 60); },
  page() { noise(.12, .12, 0, 3000, .6); },
};

/* ---------- 音乐 ---------- */
const mf = (n: number) => 440 * Math.pow(2, (n - 69) / 12);
function mv(bus: GainNode, at: number, build: (A: AudioContext, t: number, b: GainNode) => void) {
  const A = AU.ctx; if (!A) return;
  try { build(A, at, bus); } catch (e) { }
}
function vEnv(g: GainNode, at: number, a: number, peak: number, rel: number, end: number) {
  g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(peak, at + a); g.gain.setTargetAtTime(.0001, end, rel);
}
function vPad(bus: GainNode, notes: number[], at: number, dur: number, v: number) {
  mv(bus, at, (A, t, b) => {
    const f = A.createBiquadFilter(), g = A.createGain(); f.type = 'lowpass'; f.frequency.value = 1500; f.connect(g); g.connect(b);
    vEnv(g, t, .35, v, .45, t + dur);
    for (const n of notes) for (const det of [-7, 7]) {
      const o = A.createOscillator(); o.type = 'triangle'; o.frequency.value = mf(n); o.detune.value = det;
      o.connect(f); o.start(t); o.stop(t + dur + 2);
    }
  });
}
function vBass(bus: GainNode, n: number, at: number, dur: number, v: number) {
  mv(bus, at, (A, t, b) => {
    const g = A.createGain(), o = A.createOscillator(), o2 = A.createOscillator();
    o.type = 'sine'; o2.type = 'triangle'; o.frequency.value = mf(n); o2.frequency.value = mf(n + 12);
    const g2 = A.createGain(); g2.gain.value = .25; o.connect(g); o2.connect(g2); g2.connect(g); g.connect(b);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .012); g.gain.setTargetAtTime(.0001, t + dur * .6, dur * .25);
    o.start(t); o2.start(t); o.stop(t + dur + .6); o2.stop(t + dur + .6);
  });
}
function vPluck(bus: GainNode, n: number, at: number, v: number, bright = 2600, type: OscillatorType = 'triangle', dec = .28) {
  mv(bus, at, (A, t, b) => {
    const o = A.createOscillator(), f = A.createBiquadFilter(), g = A.createGain();
    o.type = type; o.frequency.value = mf(n); f.type = 'lowpass';
    f.frequency.setValueAtTime(bright, t); f.frequency.exponentialRampToValueAtTime(500, t + dec);
    o.connect(f); f.connect(g); g.connect(b);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + dec + .1);
    o.start(t); o.stop(t + dec + .2);
  });
}
function vKey(bus: GainNode, n: number, at: number, v: number, dec = 1.3) {
  mv(bus, at, (A, t, b) => {
    const g = A.createGain(), o = A.createOscillator(), o2 = A.createOscillator(), g2 = A.createGain();
    o.type = 'sine'; o2.type = 'sine'; o.frequency.value = mf(n); o2.frequency.value = mf(n) * 2.01;
    g2.gain.setValueAtTime(.35, t); g2.gain.exponentialRampToValueAtTime(.01, t + .35);
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(b);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + dec);
    o.start(t); o2.start(t); o.stop(t + dec + .1); o2.stop(t + dec + .1);
  });
}
function vKick(bus: GainNode, at: number, v: number) {
  mv(bus, at, (A, t, b) => {
    const o = A.createOscillator(), g = A.createGain();
    o.frequency.setValueAtTime(115, t); o.frequency.exponentialRampToValueAtTime(42, t + .16);
    o.connect(g); g.connect(b); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + .2);
    o.start(t); o.stop(t + .25);
  });
}
function vNoise(bus: GainNode, at: number, v: number, fc: number, type: BiquadFilterType, d: number) {
  mv(bus, at, (A, t, b) => {
    const s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain();
    s.buffer = AU.nb; f.type = type; f.frequency.value = fc;
    s.connect(f); f.connect(g); g.connect(b);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    s.start(t, Math.random() * .5); s.stop(t + d + .05);
  });
}
const vHat = (bus: GainNode, at: number, v: number, open = false) => vNoise(bus, at, v, 7600, 'highpass', open ? .12 : .035);
const vSnare = (bus: GainNode, at: number, v: number) => vNoise(bus, at, v, 1900, 'bandpass', .14);
function vSaw(bus: GainNode, n: number, at: number, dur: number, v: number, fc = 900) {
  mv(bus, at, (A, t, b) => {
    const o = A.createOscillator(), f = A.createBiquadFilter(), g = A.createGain();
    o.type = 'sawtooth'; o.frequency.value = mf(n); f.type = 'lowpass'; f.frequency.value = fc; f.Q.value = 4;
    o.connect(f); f.connect(g); g.connect(b);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.start(t); o.stop(t + dur + .05);
  });
}

interface Song { bpm: number; chords: number[][]; play(s: number, t: number, ch: number[], b: GainNode, sp: number): void; }
const SONGS: Record<string, Song> = {
  title: {
    bpm: 100, chords: [[48, 52, 55, 60], [45, 48, 52, 57], [41, 45, 48, 53], [43, 47, 50, 55]],
    play(s, t, ch, b, sp) {
      if (s === 0) vPad(b, ch.slice(1).map(n => n + 12), t, sp * 16, .03);
      if (s % 16 === 0 || s === 6 || s === 8 || s === 14) vBass(b, ch[0] - 12, t, sp * 2, .11);
      if (s % 2 === 0) vPluck(b, ch[[0, 1, 2, 1, 3, 2, 1, 2][(s / 2) % 8]] + 24, t, .045, 3000);
      if (s === 0 || s === 8) vKick(b, t, .32); if (s === 4 || s === 12) vSnare(b, t, .05); if (s % 4 === 2) vHat(b, t, .03);
    },
  },
  trade: {
    bpm: 112, chords: [[45, 48, 52, 57], [41, 45, 48, 53], [48, 52, 55, 60], [43, 47, 50, 55]],
    play(s, t, ch, b, sp) {
      if (s === 0) vPad(b, ch.slice(1).map(n => n + 12), t, sp * 16, .018);
      if (s % 2 === 0) vBass(b, ch[0] - 12 + ([0, 0, 12, 0, 0, 12, 0, 7][(s / 2) % 8]), t, sp * 1.6, .09);
      if (s % 4 === 2) { vPluck(b, ch[1] + 12, t, .028, 1800, 'square', .16); vPluck(b, ch[2] + 12, t, .022, 1800, 'square', .16); }
      vHat(b, t, s % 2 ? .012 : .022); if (s === 0 || s === 8 || s === 10) vKick(b, t, .3); if (s === 4 || s === 12) vSnare(b, t, .04);
      if (AU.tens > .03) {
        const T = AU.tense!;
        vSaw(T, ch[0] + 12 * (s % 8 === 7 ? 1 : 0), t, sp * .9, .045, 700 + AU.tens * 900);
        if (s % 2) vHat(T, t, .02); if (s === 0 || s === 3 || s === 8 || s === 11) vKick(T, t, .22);
        if (s === 0) vPad(T, [ch[0] + 25, ch[0] + 26], t, sp * 16, .012);
      }
    },
  },
  night: {
    bpm: 72, chords: [[41, 45, 48, 52], [40, 43, 47, 50], [38, 41, 45, 48], [36, 40, 43, 47]],
    play(s, t, ch, b, sp) {
      if (s === 0) { for (const n of ch.slice(1)) vKey(b, n + 12, t + (n % 3) * .012, .03, 2.6); vBass(b, ch[0] - 12, t, sp * 8, .07); }
      if (s === 10) { vKey(b, ch[2] + 12, t, .022, 1.8); vKey(b, ch[3] + 12, t + .02, .022, 1.8); }
      if (s === 8) vBass(b, ch[2] - 12, t, sp * 6, .05);
      if (s % 4 === 2) vPluck(b, ch[(s / 4 | 0) % 4] + 24, t, .016, 2200, 'sine', .5);
      if (s % 2 === 0) vHat(b, t, .006);
    },
  },
  awaken: {
    bpm: 138, chords: [[40, 43, 47, 52], [36, 40, 43, 48], [38, 42, 45, 50], [35, 39, 42, 47]],
    play(s, t, ch, b, sp) {
      if (s === 0) vPad(b, ch.slice(1).map(n => n + 24), t, sp * 16, .025);
      vPluck(b, ch[[0, 1, 2, 3, 2, 1, 2, 3][s % 8]] + 24, t, .034, 2600, 'square', .12);
      if (s % 2 === 0) vBass(b, ch[0] - 12 + (s % 8 === 6 ? 12 : 0), t, sp * 1.5, .11);
      if (s % 4 === 0) vKick(b, t, .36); if (s === 4 || s === 12) vSnare(b, t, .07); if (s % 4 === 2) vHat(b, t, .04, true);
    },
  },
  endGood: {
    bpm: 84, chords: [[48, 52, 55, 60], [47, 50, 55, 59], [45, 48, 52, 57], [41, 45, 48, 53]],
    play(s, t, ch, b, sp) {
      if (s === 0) { vPad(b, ch.slice(1).map(n => n + 12), t, sp * 16, .03); vBass(b, ch[0] - 12, t, sp * 8, .08); }
      if (s % 2 === 0) vKey(b, ch[[0, 2, 1, 3, 2, 1, 3, 2][(s / 2) % 8]] + 12, t, .03, 1.1);
      if (s === 8) vBass(b, ch[0] - 5, t, sp * 6, .06); if (s === 0 || s === 8) vKick(b, t, .14); if (s % 4 === 2) vHat(b, t, .012);
    },
  },
  endBad: {
    bpm: 76, chords: [[45, 48, 52, 57], [38, 41, 45, 50], [40, 44, 47, 52], [45, 48, 52, 57]],
    play(s, t, ch, b, sp) {
      if (s === 0) { vPad(b, ch.slice(1).map(n => n + 12), t, sp * 16, .024); vBass(b, ch[0] - 12, t, sp * 12, .07); }
      if (s % 2 === 0) vKey(b, ch[[0, 1, 2, 1, 3, 1, 2, 1][(s / 2) % 8]] + 12, t, .026, 1.4);
    },
  },
};

export function musicTick(want: string, opt: { locked: boolean; quiet: boolean; tens: number }) {
  const A = AU.ctx; if (!A || !AU.mus || A.state !== 'running') return;
  const now = A.currentTime, on = SND.sound && SND.music;
  AU.mus.gain.setTargetAtTime(on ? (opt.locked ? .28 : opt.quiet ? .22 : .42) : 0, now, .35);
  AU.lp!.frequency.setTargetAtTime(opt.locked ? 650 : 16000, now, opt.locked ? .25 : .8);
  AU.sfx!.gain.setTargetAtTime(SND.sfx ? 1 : 0, now, .05);
  AU.tens += (opt.tens - AU.tens) * .04; AU.tense!.gain.setTargetAtTime(on ? AU.tens * .85 : 0, now, .4);
  if (!on) return;
  if (want !== AU.song) {
    const old = AU.buses[AU.cur]; AU.cur = AU.cur === 'a' ? 'b' : 'a'; const nb = AU.buses[AU.cur];
    old.gain.cancelScheduledValues(now); old.gain.setTargetAtTime(0, now, .45);
    nb.gain.cancelScheduledValues(now); nb.gain.setValueAtTime(.0001, now); nb.gain.setTargetAtTime(1, now + .05, .5);
    AU.song = want; AU.step = 0; AU.next = now + .08;
  }
  const song = SONGS[want] || SONGS.title;
  const sp = 60 / song.bpm / 4;
  while (AU.next < now + .22) {
    const step = AU.step % 16, bar = Math.floor(AU.step / 16), ch = song.chords[bar % song.chords.length];
    song.play(step, AU.next, ch, AU.buses[AU.cur], sp);
    AU.next += sp; AU.step++;
  }
}
