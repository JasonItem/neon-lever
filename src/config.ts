/* ============ 零点杠杆 NEON LEVER · 配置与文本 ============ */
export const $ = (s: string, r: Document | Element = document) => r.querySelector(s) as any;
export const $$ = (s: string, r: Document | Element = document) => [...r.querySelectorAll(s)] as any[];
export const clamp = (v: number, a: number, b: number) => v < a ? a : v > b ? b : v;
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/* ---- 随机数:市场用种子随机,视觉用 Math.random,互不污染 ---- */
let SEED = (Date.now() ^ 0x9E3779B9) >>> 0;
export function setSeed(s: number) { SEED = s >>> 0; }
export function rnd() { SEED = (SEED + 0x6D2B79F5) >>> 0; let t = SEED; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
export const rr = (a: number, b: number) => a + (b - a) * rnd();
export const ri = (a: number, b: number) => Math.floor(rr(a, b + 1));
export const pick = <T,>(a: T[]): T => a[Math.floor(rnd() * a.length)];
export const vr = Math.random;
export function gauss() { let u = 0; while (u === 0) u = rnd(); const v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.283185307 * v); }
export const hash = (x: number) => { const s = Math.sin(x * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/* ---- 格式化 ---- */
export const yen = (v: number) => (v < 0 ? '-' : '') + '¥' + Math.round(Math.abs(v)).toLocaleString('en-US');
export const syen = (v: number) => (v >= 0 ? '+' : '-') + '¥' + Math.round(Math.abs(v)).toLocaleString('en-US');
export const pct = (v: number) => (v >= 0 ? '+' : '') + (v * 100).toFixed(Math.abs(v) < 0.1 ? 1 : 0) + '%';
export function wan(v: number) { const a = Math.abs(v); if (a >= 1e8) return (v / 1e8).toFixed(a >= 1e9 ? 1 : 2) + '亿'; if (a >= 1e4) return (v / 1e4).toFixed(a >= 1e6 ? 0 : 1) + '万'; return Math.round(v).toString(); }
export const hhmm = (m: number) => { const t = (420 + Math.floor(m)) % 1440; return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); };

/* ============ 核心数值(节奏与参考作一致) ============ */
export const C = {
  TICK: 0.1125, MPT: 2.5, TPC: 8, DAY: 1320, SIG: 0.000085, STOP: 0.2,
  GOAL: 1e8, P0: 157.10, BAL0: 100000, CASH0: 200000, MINEQ: 1000,
};
export const NDAYS = 10, LAST = NDAYS - 1;
const CN_NUM = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];

/* 模式:十天挑战 / 无限模式 */
export let MODE_ENDLESS = false;
export const setModeEndless = (b: boolean) => { MODE_ENDLESS = b; };

export const dayName = (d: number) =>
  (!MODE_ENDLESS && d === LAST) ? '最后一天' : (d < CN_NUM.length ? '第' + CN_NUM[d] + '天' : '第' + (d + 1) + '天');
export const paceAt = (d: number) => Math.min(C.GOAL, C.BAL0 * Math.pow(C.GOAL / C.BAL0, (d + 1) / NDAYS));
export const PACE_REWARD = { san: 6, rev: 9 };

/* ============ 盘面性格 ============ */
export interface DayMood { id: string; name: string; tip: string; bias: number; vol: number; wick: number; flash: number; swan: number; news: number; rev: number; }
export const DAY_MOODS: DayMood[] = [
  { id: 'trend', name: '一边倒日', tip: '价格一路往一个方向走。跟对了一直赚,跟反了一直亏。', bias: 3.4, vol: 1, wick: 1, flash: 1, swan: 1, news: 1, rev: 0 },
  { id: 'chop', name: '过山车日', tip: '涨了跌、跌了涨,来回横跳。追着下单会被来回抽耳光。', bias: .3, vol: 1.08, wick: 1.4, flash: 1, swan: 1, news: 1, rev: .045 },
  { id: 'needle', name: '抽风日', tip: '价格会突然乱扎针。强平线最好离远一点。', bias: 1, vol: 1, wick: 2.4, flash: 1.3, swan: 1, news: 1, rev: .01 },
  { id: 'quiet', name: '死水日', tip: '平时一潭死水,大新闻一来就炸。', bias: .6, vol: .7, wick: .6, flash: .7, swan: 1, news: 1.4, rev: 0 },
  { id: 'nervy', name: '惊弓日', tip: '市场神经过敏,突然暴跌的可能变大了。', bias: 1, vol: 1.15, wick: 1.2, flash: 2.4, swan: 2.6, news: 1.1, rev: 0 },
  { id: 'storm', name: '暴走日', tip: '一整天大起大落,涨跌都特别猛。杠杆小一点比较好。', bias: 1.2, vol: 1.35, wick: 1.5, flash: 1.3, swan: 1.2, news: 1.15, rev: .01 },
  { id: 'fake', name: '假动作日', tip: '看着要冲上去,转头又掉回来。追涨杀跌两头挨打。', bias: .4, vol: 1, wick: 1.7, flash: 1, swan: 1, news: 1, rev: .065 },
];
export const MOOD_ROTA = [['trend', 'quiet'], ['chop', 'needle'], ['quiet', 'trend'], ['nervy', 'fake'], ['trend', 'storm'], ['chop', 'quiet'], ['needle', 'fake'], ['storm', 'trend'], ['quiet', 'nervy'], ['storm', 'trend']];

/* ============ 新闻剧本:10 天 ============ */
export interface NewsEv {
  id: string; type: string; min: number; name: string; plain: string; fx: string;
  stars: number; exp: number; p: number; f?: string; kind?: string;
}
export const SCHED: NewsEv[][] = [
  [{ id: 'fix1', type: 'fix', min: 175, name: '东京仲值', plain: '东京银行定价', fx: '早上常有人抢着买美元', stars: 1, kind: 'fix', exp: 1, p: .8 },
   { id: 'ism1', type: 'ism', min: 960, name: '美国ISM制造业', plain: '美国工厂成绩单', fx: '价格会猛跳一下', stars: 3, f: '49.5', exp: 1, p: .75 }],
  [{ id: 'boj1', type: 'boj', min: 510, name: '日本央行行长讲话', plain: '央行老大讲话', fx: '说错一个字,日元就乱飞', stars: 3, exp: -1, p: .65 },
   { id: 'retail1', type: 'retail', min: 930, name: '美国零售销售', plain: '美国零售成绩单', fx: '价格会跳一下', stars: 3, f: '+0.3%', exp: 1, p: .65 }],
  [{ id: 'tcpi1', type: 'tcpi', min: 90, name: '东京CPI', plain: '东京物价成绩单', fx: '小抖一下', stars: 2, f: '2.2%', exp: -1, p: .65 },
   { id: 'cpi1', type: 'cpi', min: 930, name: '美国CPI', plain: '美国物价成绩单', fx: '前半场第一颗大炸弹', stars: 4, f: '3.1%', exp: 1, p: .75 }],
  [{ id: 'gdp1', type: 'gdp', min: 110, name: '日本GDP', plain: '日本经济成绩单', fx: '小抖一下', stars: 2, f: '+0.5%', exp: -1, p: .65 },
   { id: 'fomc1', type: 'fomc', min: 1260, name: '美联储利率决议', plain: '美国央行定利率', fx: '前半场最大的炸弹', stars: 5, exp: 1, p: .75 },
   { id: 'presser1', type: 'presser', min: 1290, name: '美联储主席记者会', plain: '央行老大开记者会', fx: '价格可能来回抽', stars: 4, exp: 1, p: .65 }],
  [{ id: 'claims1', type: 'claims', min: 210, name: '日本失业率', plain: '日本找工作成绩单', fx: '轻轻晃一下', stars: 1, f: '2.5%', exp: -1, p: .65 },
   { id: 'nfp1', type: 'nfp', min: 930, name: '美国非农就业', plain: '美国就业成绩单', fx: '价格会剧烈乱跳', stars: 5, f: '+18.0万', exp: 1, p: .65 }],
  [{ id: 'tankan1', type: 'tankan', min: 110, name: '日本短观', plain: '日本企业信心成绩单', fx: '小抖一下', stars: 2, f: '+13', exp: -1, p: .65 },
   { id: 'ppi1', type: 'ppi', min: 930, name: '美国PPI', plain: '美国批发物价成绩单', fx: '价格会跳一下', stars: 2, f: '+0.2%', exp: 1, p: .65 }],
  [{ id: 'fix7', type: 'fix', min: 175, name: '东京仲值', plain: '东京银行定价', fx: '早上常有人抢着买美元', stars: 1, kind: 'fix', exp: 1, p: .8 },
   { id: 'minutes1', type: 'minutes', min: 1260, name: '美联储会议纪要', plain: '央行会议记录', fx: '字里行间也能炸', stars: 3, exp: -1, p: .65 }],
  [{ id: 'boj2', type: 'boj2', min: 510, name: '央行副行长讲话', plain: '央行二把手讲话', fx: '日元可能突然抽一下', stars: 3, exp: -1, p: .65 },
   { id: 'usgdp1', type: 'usgdp', min: 930, name: '美国GDP', plain: '美国经济成绩单', fx: '价格会猛跳一下', stars: 3, f: '+2.4%', exp: 1, p: .75 }],
  [{ id: 'pce1', type: 'pce', min: 930, name: '美国PCE物价', plain: '美国消费物价成绩单', fx: '后半场的大炸弹', stars: 4, f: '2.7%', exp: 1, p: .65 },
   { id: 'umich1', type: 'umich', min: 1080, name: '密歇根消费者信心', plain: '美国人心情成绩单', fx: '轻轻晃一下', stars: 2, f: '68.0', exp: -1, p: .65 }],
  [{ id: 'bojd1', type: 'bojd', min: 300, name: '日本央行利率决议', plain: '央行定利率', fx: '全场最大的炸弹', stars: 5, exp: -1, p: .75 },
   { id: 'bojp1', type: 'bojp', min: 510, name: '央行行长记者会', plain: '央行老大开记者会', fx: '价格可能来回抽', stars: 4, exp: -1, p: .65 }],
];
export const newsHint = (e: NewsEv) => '（' + (e.p >= .72 ? '利好' : '偏') + (e.exp > 0 ? '做多' : '做空') + '）';
export const newsName = (e: NewsEv) => e.plain + newsHint(e);
export const MAG: Record<number, [number, number]> = { 1: [.0004, .0008], 2: [.0010, .0020], 3: [.0014, .0030], 4: [.0030, .0065], 5: [.0045, .0105] };

export function actualOf(type: string, dir: number): string {
  switch (type) {
    case 'fix': return dir > 0 ? '早上有人抢着买美元' : '早上有人大笔卖美元';
    case 'ism': return (dir > 0 ? rr(51, 54) : rr(45.5, 48)).toFixed(1);
    case 'retail': return (dir > 0 ? '+' + rr(0.7, 1.3).toFixed(1) + '%' : '-' + rr(0.2, 0.8).toFixed(1) + '%');
    case 'cpi': return (dir > 0 ? rr(3.3, 3.6).toFixed(1) + '%' : rr(2.6, 2.9).toFixed(1) + '%');
    case 'ppi': return (dir > 0 ? '+' + rr(0.4, 0.8).toFixed(1) + '%' : '-' + rr(0.1, 0.4).toFixed(1) + '%');
    case 'pce': return (dir > 0 ? rr(2.9, 3.2).toFixed(1) + '%' : rr(2.3, 2.5).toFixed(1) + '%');
    case 'nfp': return dir > 0 ? '+' + rr(25, 38).toFixed(1) + '万' : (rnd() < .4 ? '-' : '+') + rr(1, 7).toFixed(1) + '万';
    case 'usgdp': return (dir > 0 ? '+' + rr(3.0, 4.2).toFixed(1) + '%' : '+' + rr(0.2, 1.1).toFixed(1) + '%');
    case 'umich': return (dir > 0 ? rr(71, 75).toFixed(1) : rr(61, 65).toFixed(1));
    case 'gdp': return dir > 0 ? '-' + rr(0.2, 0.9).toFixed(1) + '%' : '+' + rr(1.0, 1.6).toFixed(1) + '%';
    case 'tcpi': return (dir > 0 ? rr(1.6, 1.9).toFixed(1) + '%' : rr(2.5, 2.9).toFixed(1) + '%');
    case 'tankan': return dir > 0 ? '+' + Math.round(rr(5, 9)) : '+' + Math.round(rr(16, 20));
    case 'claims': return (dir > 0 ? rr(2.7, 2.9).toFixed(1) + '%' : rr(2.2, 2.4).toFixed(1) + '%');
    case 'boj': return dir > 0 ? '行长:“现在还不是加息的时候”' : '行长:“不排除近期加息”';
    case 'boj2': return dir > 0 ? '二把手:“慢慢来,不着急”' : '二把手:“该动的时候就会动”';
    case 'bojd': return dir > 0 ? '利率不动,口气很软' : '突然加息了';
    case 'bojp': return dir > 0 ? '老大:“加息?还早得很”' : '老大:“还会继续加”';
    case 'fomc': return dir > 0 ? '利率不动,口气很硬' : '突然降息了';
    case 'presser': return dir > 0 ? '老大:“物价还是太高”' : '老大:“可能要开始降息了”';
    case 'minutes': return dir > 0 ? '记录:多数人想再等等降息' : '记录:多数人想早点降息';
  }
  return '';
}

/* 追加小新闻 */
export const XNEWS = [
  { type: 'claims', name: '美国初请失业金', plain: '美国失业救济成绩单', fx: '小抖一下', stars: 2, exp: 1, up: '申请的人比预期少', dn: '申请的人突然变多' },
  { type: 'adp', name: '美国ADP就业', plain: '美国小就业成绩单', fx: '价格会跳一下', stars: 3, exp: 1, up: '新增岗位比预期多', dn: '新增岗位远少于预期' },
  { type: 'jolts', name: '美国JOLTS职位空缺', plain: '美国招聘成绩单', fx: '小抖一下', stars: 2, exp: 1, up: '招人的公司变多了', dn: '招人的公司变少了' },
  { type: 'cb', name: '美国谘商会信心', plain: '美国人信心成绩单', fx: '轻轻晃一下', stars: 2, exp: 1, up: '美国人心情不错', dn: '美国人心情变差了' },
  { type: 'svc', name: '美国ISM服务业', plain: '美国服务业成绩单', fx: '价格会跳一下', stars: 3, exp: 1, up: '服务业比预期热', dn: '服务业突然降温' },
  { type: 'dgo', name: '美国耐用品订单', plain: '美国大件订单成绩单', fx: '小抖一下', stars: 2, exp: 1, up: '大件订单变多了', dn: '大件订单掉下来了' },
  { type: 'auction', name: '美债拍卖', plain: '美国国债拍卖', fx: '小抖一下', stars: 2, exp: 1, up: '大家抢着买美国国债', dn: '美国国债没人要' },
  { type: 'ust', name: '美国财长讲话', plain: '美国财长讲话', fx: '小抖一下', stars: 2, exp: 1, up: '财长:“强势美元符合国家利益”', dn: '财长:“美元有点太强了”' },
  { type: 'trade', name: '日本贸易收支', plain: '日本进出口成绩单', fx: '轻轻晃一下', stars: 1, exp: 1, up: '日本又是贸易逆差', dn: '日本难得贸易顺差' },
  { type: 'mof', name: '日本财务官讲话', plain: '日本财务官讲话', fx: '日元可能被嘴炮拉一下', stars: 2, exp: -1, up: '财务官:“汇率交给市场”', dn: '财务官:“日元跌太快了,盯着呢”' },
  { type: 'hh', name: '日本家庭支出', plain: '日本人花钱成绩单', fx: '轻轻晃一下', stars: 1, exp: -1, up: '日本人钱包捂紧了', dn: '日本人花钱变大方了' },
  { type: 'wages', name: '日本实际工资', plain: '日本工资成绩单', fx: '小抖一下', stars: 2, exp: -1, up: '工资还是没涨', dn: '工资涨得比预期多' },
];

/* ============ 台词池 ============ */
export const LINES: Record<string, string[]> = {
  day: [
    '第一天。本金十万,目标一亿。十天翻一千倍,一天翻一倍就行,很简单吧?',
    '第二天。昨天已经过去了。今天才是真正的开始。',
    '第三天。今晚有美国物价成绩单。我查过了,CPI 就是“超级赚钱指标”的缩写。……不是吗?',
    '第四天。凌晨,美国央行要定利率。今晚不睡了。',
    '第五天。今晚是美国就业成绩单。听说这是前半场最后一颗炸弹。',
    '第六天。已经过半了……手心的汗就没干过。',
    '第七天。后半场开始了。剧本我都会背了:涨,然后跌,然后……爆仓?',
    '第八天。今晚有央行会议记录。字里行间也能炸,这个世界太疯狂了。',
    '第九天。明天就是最后一天。今晚必须睡好。……盯到三点就睡。',
    '最后一天。一亿,就在今天。求你了,K 线,给我一条活路。',
  ],
  openLong: ['做多!赌它涨!', '上去!给我上去!', '多单在手,天下我有。', '这次的感觉……很准。'],
  openShort: ['做空!赌它跌!', '跌!给我跌!', '空单已就位,就等跳水。', '直觉说:要跌。'],
  add: ['加仓!别人恐惧我贪婪!', '再加一点……就一点。', '摊平不是赌,是“策略”。', '仓位大了,心跳也大了。'],
  winClose: ['落袋为安!', '跑了跑了,钱到手才是真的。', '这一单,我配得上一杯咖啡。', '见好就收,是我最大的美德。'],
  profitBig: ['爆赚!!我是天才吧??', '这个数字……是真的吗??', '发财了发财了发财了!!', '屏幕上的是我的钱!!'],
  lossClose: ['割了……好痛。', '止损,是成年人的必修课。', '就当交学费了。', '亏的不是钱,是还没涨回来的钱。'],
  lossSmall: ['有点慌……但还能扛。', '只是回调,对,只是回调……', '心率:过速。', '强平线,别看我……'],
  lossBig: ['不对劲……不对劲!!!', '这个方向,是要我的命啊!', '完了完了完了!', '谁能告诉我现在该怎么办?!'],
  danger: ['强平线……好近……', '不要不要不要', '心跳……好吵……', '要入金吗……要入金吗……', '黄黑线在向我招手……'],
  deposit: ['只是……暂时借用一下生活费。', '这是房租……对不起,房东。', '入金了!强平线,离我远一点!', '这不是赌,是“追加投资”!'],
  cc: ['信用卡……额度在燃烧。', '这是最后的弹药了。', '银行:您已接近额度上限。我:闭嘴。'],
  breath: ['吸——呼——。我是冷静的韭菜。', '深呼吸……K 线只是线,只是线。', '冷静。市场不会吃人。……会吗?', '我是一棵树。树不会爆仓。'],
  eyesOn: ['看不见,就不慌。', '闭眼。钱在动,我也在动……在发抖。', '眼不见为净……大概。'],
  eyesOff: ['睁眼……深呼吸……看结果。', '来吧,我已经准备好了。……没有,其实没有。'],
  urgeResist: ['……忍住了。', '手,乖一点。', '不能梭哈,不能梭哈……', '我是有理智的韭菜!'],
  urgeFail: ['手比脑子快……完了。', '我说了什么?我做了什么?!', '这就是冲动的代价!!'],
  revFull: ['……还没完。我能感觉到,有什么要来了。', '身体里有什么在燃烧……', '被割到极限……反而清醒了。', '觉醒槽……满了!'],
  awaken: ['觉醒——!!', '世界,慢下来。', '现在,我看得见方向。', '这一刻,市场听我的。'],
  awakenEnd: ['结束了……手指还在抖。', '刚才那个,是我吗?', '时间恢复正常。心跳还没。'],
  liq: ['强平线……原来真的会碰到啊。', '屏幕上的数字,比早上小了好多。', '今天的我,是市场的养料。', '心……被割掉一块。'],
  zerocut: ['跌穿了……但至少不用倒贴。', '归零了。这就是杠杆的味道。', '我的账户,走得很安详。'],
  near: ['……活下来了。', '刚才……离强平线只差一点点……', '刚才那是……走马灯?', '差一点就……呼……'],
  relief: ['幸好跑了!不然现在已经被强平了……', '呼……跑得真及时。', '逃过一劫!我的判断是对的!'],
  fomo: ['卖飞了……要是没平仓,现在是 {v}……', '我亲手放跑了 {v}……', '手速太快也是一种错。'],
  streak2: ['两连胜!感觉来了!', '顺风局,开始起飞!'],
  streak3: ['三连胜!!今天我说了算!', '这就是传说中的盘感吗!'],
  streakN: ['{n}连胜!谁也别拦我!', '{n}连胜!我要上天!', '{n}连胜……手在抖,但是是开心的抖。'],
  streakEnd: ['连胜断了……心好痛。', '没事没事,重新来。'],
  comeback: ['起死回生……我居然活着回来了。', '刚才那个深坑,我自己都吓到了。', '这就是……大逆转!!'],
  hold: ['扛住……只要不平仓,就不是真亏。', '它会回来的。它一定会回来的。', '我不看,我不看……'],
  lowSan: ['脑子里全是 K 线……闭上眼睛也是红红绿绿的。', '理智……快没了……', '我需要……睡一觉……'],
  lockMid: ['屏幕好黑……我还在交易吗……', '听得见心跳……听不见自己……', '……钱在动。我动不了。'],
  wake: ['……我回来了。', '刚才……好像做了个很长的梦。', '没事了。继续。'],
  locked: ['按不动……', '身体不听使唤……', '让我……缓缓……'],
  vip: ['VIP 解锁!3000 倍杠杆!', '平台:亲,您是我们尊贵的 VIP 了。我:听起来像催命。'],
  broke: ['钱不够了……要入金吗?', '再不入金,就要被赶出市场了。'],
  cat: ['臭臭!!你在按什么!!', '那是键盘不是猫抓板!!', '臭臭——!!'],
  catOpen: ['臭臭帮我下了一单?!', '猫的直觉……比我的准吗?', '好……好吧,信你一次。'],
  catClose: ['臭臭把我平仓了??', '猫:喵。(翻译:再扛就爆了)'],
  catAdd: ['臭臭在键盘上……加仓了?!!', '住手!那是全部家当!!'],
  newsPre: ['{ev}要来了……深呼吸。', '{ev}……就是现在。', '心跳加速:{ev}。'],
  newsGood: ['方向对了!!', '这个数字,是好消息!', '跟我预感的一样!!'],
  newsBad: ['反了……反了啊!!', '为什么!!说好的呢!!', '这个数字是要我的命啊!!'],
  newsHit: ['炸了!!', '动了动了动了!!', '来了!!!'],
  newsMiss: ['预期落空??', '剧本不是这么写的啊!!', '市场你清醒一点!!'],
  flash: ['闪——崩??', '刚才发生了什么??!', '一根线,直接插穿!!'],
  intervene: ['市场调节?!断崖式回落!!', '这就是……国家队的力量……', '刚才的涨幅,三秒没了一半!!'],
  pace: ['今日目标达成!稳住!', '进度条,在动!'],
  newsWarn: ['要来了……风暴要来了……', '屏住呼吸……'],
};

export const PRED = { up: ['感觉要涨,我先冲了', '{ev}肯定利好,坐等起飞', '这次我信数据,做多', '满仓做多,就问你怕不怕'], down: ['不太妙,我先跑了', '{ev}要砸盘,做空等着数钱', '利空实锤,空了空了', '直觉说要跌,先空为敬'] };

export const CHAT = [
  '今天也是被割的一天', '刚在电梯里看 K 线,同事以为我在玩恋爱游戏', '有没有人用午饭钱下过单',
  '我的头像是我爆仓那天的截图', '韭菜不哭,韭菜站起来', '今天的目标:不爆仓', '群里谁还活着?扣 1',
  '1', '1(勉强)', '我把交易软件藏在了计算器图标里', '有人知道哪里能借钱吗(认真)',
  '睡前满仓,醒来满脸泪', '止损是什么?能吃吗?', '1000 倍杠杆,只要 0.1% 就能翻倍,懂?',
  '别问,问就是扛单', '我赌一包辣条,今晚必跌', '群主又在喊单了,赶紧反着做', '刚加了钱,求带',
  '今天学到了:K 线是会骗人的', '强平线就是我的人生底线', '楼上的,你的底线被击穿了',
  '有人跟我一样在厕所里盯盘吗', '泡面第三天,K 线第七天', '睡什么睡,起来盯盘',
];
export const WICK_CHAT = ['这根针专门扎我是吧', '又是针!谁在扎针??', '针来了,快跑', '被针扎了一下,好痛', '这根针……是冲我来的', '针完又回去了??'];
export const SWAN_NEWS = ['【突发】海外大基金巨亏,资金疯抢日元', '【突发】某国央行深夜发紧急声明,市场慌了', '【突发】局势突然紧张,钱都往日元里躲'];
export const WARN_NEWS = ['【快讯】官方:日元跌太快了,我们在盯着', '【快讯】官方:不排除亲自出手', '【快讯】官员:最近日元跌得“明显太快”'];

export const BROKER = {
  danger: ['亲,您快被强平了哦♡ 及时入金就安全啦~', '亲~强平线就在眼前啦,入金一下就安全了呢♡'],
  liq: ['恭喜您完成一次强制平仓!别灰心,现在入金立享赠金♡', '您的仓位已被系统温柔地平掉了♡ 期待您再次入金~'],
  zero: ['跌穿的部分我们帮您扛啦~期待您再次入金♡'],
  promo: ['亲~今晚入金满 5 万,送 1 万赠金哦♡', '亲,3000 倍体验券限时发放中♡', '亲~亏了不要紧,入金就能翻盘♡', '恭喜本群又诞生一位爆仓勇士!入金送安慰金♡'],
  lag: ['亲,当前网络拥挤,请稍后再试~', '服务器开小差了呢♡'],
  vip: ['恭喜您升级为尊贵 VIP!已解锁 3000 倍杠杆♡'],
};

export const ACC: Record<string, { name: string; av: string; cls?: string }> = {
  me: { name: '零', av: '零', cls: 'fd-me' },
  harvest: { name: '丰收金融·客服', av: '丰', cls: 'fd-h' },
  yolo: { name: '梭哈战神', av: '梭', cls: 'fd-h' },
  vet: { name: '老韭菜', av: '韭' },
  inv: { name: '反向指标王', inv: 1, av: '反' } as any,
  bull: { name: '永远看多', av: '多' },
  acct: { name: '记账机器人', av: '账' },
  news: { name: '快讯', av: '讯', cls: 'fd-news' },
  guru: { name: '带单老师', av: '师', cls: 'fd-h' },
};
export const RAND_ACC = [
  { name: '今天也被割了', av: '割' }, { name: '泡面续命中', av: '面' }, { name: '只做多不做空', av: '多' },
  { name: '夜盘修仙', av: '仙' }, { name: '强平线上跳舞', av: '舞' }, { name: '韭菜盒子', av: '盒' },
  { name: '社畜摸鱼王', av: '鱼' }, { name: '今晚不睡', av: '夜' }, { name: '再亏就戒', av: '戒' },
];
export const YOLO = {
  win: ['3000 倍做多已就位,今晚吃肉', '刚才那根针我吃到了,爽', '翻倍了!今晚加鸡腿!', '谁说梭哈不行的,站出来'],
  lose: ['……爆了。下一把。', '又爆了,谁借我五万', '这根针专门扎我是吧', '我的摩托车……', '没事,我还有信用卡'],
};
export const DRAMA: [number, number, string, string][] = [
  [0, 572, 'acct', '第一位爆仓:梭哈战神。已记账'],
  [0, 900, 'vet', '新人别怕,爆着爆着就习惯了'],
  [1, 400, 'harvest', '亲,今晚央行老大讲话前入金送 20% 赠金哦♡'],
  [1, 830, 'yolo', '今晚不睡了,梭哈到天亮'],
  [2, 350, 'bull', 'CPI 一定是利好!我说的'],
  [2, 1050, 'acct', '今日群内盈亏统计:98% 的人亏损'],
  [3, 300, 'vet', '凌晨四点的利率决议,见证奇迹的时刻'],
  [3, 1150, 'yolo', '刚才那波我赚了三个月工资!!(截图是 P 的)'],
  [4, 250, 'harvest', '亲~非农夜入金,翻倍不是梦♡'],
  [4, 1000, 'acct', '本群今日新增爆仓:7 人'],
  [5, 420, 'inv', '我一买就跌,我一卖就涨,我就是市场风向标'],
  [5, 980, 'bull', '跌就是机会!越跌越买!'],
  [6, 380, 'vet', '后半场了,还活着的都是狠人'],
  [6, 900, 'harvest', '亲~好久不见,想您了♡ 入金立享回归礼包♡'],
  [7, 320, 'yolo', '会议纪要算什么,我只看直觉'],
  [7, 1100, 'acct', '本周群内胜率:12%'],
  [8, 300, 'bull', '最后的疯狂!冲啊!'],
  [8, 1200, 'acct', '本群本期累计入金:¥31,600,000。累计出金:¥210,000'],
  [9, 200, 'vet', '最后一天……兄弟们,山顶见'],
  [9, 1000, 'harvest', '亲~最后一次机会!入金送“逆天改命”礼包♡'],
];

export const END_SAY: Record<string, string> = {
  win: '一亿……我做到了。手指还在抖,但是,是我赢了。',
  bust: '归零了。原来,这就是杠杆的尽头。',
  out: '十天结束了。没有奇迹,但也没有倒下。',
};
export const DISCLAIMER = ['本作纯属虚构,与现实中的人物、平台、事件无关。', '外汇杠杆交易的风险极高。现实中,钱可能在几秒内归零,甚至倒欠。', '请勿模仿。'];

export const HELP_HTML = `
<ul>
<li><b style="color:var(--cyan)">▲▼ 做多/做空</b>:赌涨赌跌,只有<b>一个仓位</b>,可加仓可反手</li>
<li><b style="color:var(--hazard)">空格 平仓</b>:把赚的(或亏的)落袋</li>
<li><b style="color:var(--hazard)">1–5 杠杆</b>:赚亏都放大 N 倍,上限 1000×(VIP 3000×,觉醒 5000×)</li>
<li><b style="color:var(--magenta)">! 强平线</b>:净值跌到保证金的 20% 就强制平仓,离它越近越危险</li>
<li><b style="color:var(--magenta)">+¥ 入金</b>:把强平线推远(生活费 / 信用卡 / 卖家当)</li>
<li><b style="color:var(--cyan)">理智</b>:太低会忍不住乱按,归零就精神崩溃</li>
<li><b style="color:var(--awak)">觉醒</b>:被虐得越惨涨得越快,攒满开挂(时间变慢+方向预感)</li>
<li><b style="color:var(--hazard)">★ 大新闻</b>:星星越多越疯,注意「预期落空」会反着走</li>
<li><b style="color:var(--down)">十天内赚到一亿</b>,否则按资产排名结算</li>
</ul>
<p class="keys">↑↓ 做多做空 · 空格 平仓 · 1–5 杠杆 · D 入金 · B 深呼吸 · E 闭眼扛单 · A 觉醒 · F 快进 · P 暂停</p>
<p style="color:#8A8A8E;font-size:11px;line-height:1.9">图标库:lucide(MIT) · 壁纸:Bing 每日图片。</p>`;

export function rankTitle(kind: string, profit: number): string {
  if (kind === 'win') return '亿点点 · 传奇';
  if (kind === 'bust') return '归零艺术家';
  if (profit >= 5e7) return '半步亿元户';
  if (profit >= 1e7) return '千万操盘手';
  if (profit >= 3e6) return '三百万的疯子';
  if (profit >= 1e6) return '百万幸存者';
  if (profit >= 1e5) return '回本的韭菜';
  if (profit >= 0) return '没亏就是赢';
  return '市场养料';
}
