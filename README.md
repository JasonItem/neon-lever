# 零点杠杆 · NEON LEVER

[![Play Online](https://img.shields.io/badge/Play-Online-1668E3?style=for-the-badge)](https://neon-lever.vercel.app)
[![Deployed on Vercel](https://img.shields.io/badge/Deploy-Vercel-000000?style=for-the-badge&logo=vercel)](https://vercel.com/jasontomail-3124s-projects/neon-lever)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)

> **十天 · 一亿 · 别爆仓**  
> 在一台虚构的 macOS「零点 OS」上，用专业交易终端操作外汇保证金市场。  
> 本金 ¥100,000，目标 ¥100,000,000。高杠杆放大利润，也放大毁灭。

**在线游玩：** [https://neon-lever.vercel.app](https://neon-lever.vercel.app)

开源仓库：[https://github.com/JasonItem/neon-lever](https://github.com/JasonItem/neon-lever)

---

## 游戏简介

《零点杠杆》是一款**浏览器单机叙事交易模拟游戏**。你坐在霓虹赛博风格的暗夜交易桌面前，通过 **NEON TRADE** 终端盯盘、下单、扛单、入金；桌面宠物「臭臭」会在旁游荡；「韭菜群」里散户喊单、客服甜言蜜语骗你加钱。

软件界面冷静克制；**崩溃、狂喜、震颤与裂痕发生在软件之外**——壁纸光晕、桌面震动、世界裂纹、脑内大字 splash。

> ⚠️ **免责声明**  
> 本作纯属虚构，与现实人物、平台、事件无关。  
> 外汇杠杆交易风险极高，现实中本金可能几秒归零甚至倒欠。**请勿模仿。**

---

## 核心玩法

| 系统 | 说明 |
|------|------|
| **十天挑战** | 每天一个交易时段（可快进），收盘夜结算 → 睡觉 → 下一天 |
| **多订单保证金** | 做多 / 做空，保证金 + 杠杆（100×–5000×），独立爆仓价 |
| **心智系统** | 理智 SAN、冲动 QTE、精神崩溃、觉醒槽、闭眼扛单、深呼吸 |
| **市场引擎** | 随机游走 + 盘面性格 + 10 天新闻剧本 + 插针 / 闪崩 / 黑天鹅 |
| **隐藏事件** | 猫踩键盘乱下单、日本政府市场调节、卖飞 FOMO、摊平陷阱 |
| **桌面模拟** | macOS 菜单栏 / Dock / 可拖拽缩放窗口 / 微信风韭菜群 / 壁纸主题 |

### 胜利与失败

- **胜利**：任一时刻现金余额 ≥ **¥1 亿**，或第十天收盘按资产排名结算称号  
- **失败**：资产 < ¥1,000 且无处筹钱 → 归零  
- **节奏线**：每天有目标进度线，达标奖励理智与觉醒

---

## 操作说明

### 键盘

| 按键 | 功能 |
|------|------|
| `↑` / `↓` | 做多 / 做空（快捷） |
| `Space` | 平仓 |
| `1`–`5` | 切换杠杆档位 |
| `D` | 入金 / 资金管理 |
| `B` | 深呼吸（恢复理智） |
| `E` | 闭眼扛单 |
| `A` | 觉醒（槽满后） |
| `F` | 快进 |
| `P` | 暂停 |

### 鼠标 / 触控

- 交易窗口右侧下单台：选方向 → 填保证金 → 选杠杆 → **下单**
- 订单表可单独平仓或「全部平仓」
- 桌宠「臭臭」：单击抚摸、拖拽移动、双击跳跃
- 菜单栏 / Dock：打开窗口、切换壁纸、查看玩法与关于

---

## 在线游玩 & 本地运行

### 直接玩

打开：**[https://neon-lever.vercel.app](https://neon-lever.vercel.app)**

建议桌面端 Chrome / Edge / Firefox；首次点击页面后才会启用音频（浏览器策略）。

### 本地开发

```bash
# 需要 Node.js 18+
npm install
npm run dev
```

浏览器访问终端提示的本地地址（默认 `http://localhost:5173`）。

### 生产构建

```bash
npm run build
npm run preview
```

构建产物在 `dist/`。

---

## 技术栈

| 层 | 选型 | 说明 |
|----|------|------|
| 语言 | TypeScript | 够用即可，无强制过度严格 |
| 构建 | Vite 5 | 开发热更 + 静态资源打包 |
| 渲染 | Canvas 2D + DOM | K 线 / 特效层 + macOS 式 HUD |
| 音频 | Web Audio API | 全程序化合成 BGM / SFX，无音频文件 |
| 图标 | [lucide](https://lucide.dev) (MIT) | 菜单栏 / Dock / 聊天等 |
| 存档 | `localStorage` | 设置与续关 |
| 托管 | [Vercel](https://vercel.com) | 推送 `main` 自动部署 |

### 源码结构

```
├── index.html              # 桌面壳、交易窗、聊天窗、样式
├── vercel.json             # Vercel 构建与 SPA 回退
├── src/
│   ├── main.ts             # 入口
│   ├── game.ts             # 主循环、图表、玩法编排
│   ├── core.ts             # 交易 / 市场 / 心智核心逻辑
│   ├── config.ts           # 数值常量、新闻剧本、文案
│   ├── desktop.ts          # 窗口拖拽缩放、菜单、Dock
│   ├── ui.ts               # HUD / 弹窗 / 结算
│   ├── fx.ts               # 震屏、裂纹、粒子、splash
│   ├── art.ts              # 壁纸与程序化绘制
│   ├── audio.ts            # WebAudio 音序与音效
│   ├── pet.ts              # 桌宠「臭臭」
│   ├── icons.ts            # lucide 图标装配
│   └── assets/pet/         # 宠物精灵图集 (CC BY 4.0)
├── canvas/documents/       # 设计文档（主玩法 / 视觉）
└── CREDITS.md              # 第三方素材署名
```

设计文档详见：[`canvas/documents/main.md`](canvas/documents/main.md)。

---

## 素材与署名

详见 [`CREDITS.md`](CREDITS.md)。

| 资产 | 来源 | 许可证 |
|------|------|--------|
| 桌宠「臭臭」精灵图集 | [l-yanjunnn/chouchou-codex-pet](https://github.com/l-yanjunnn/chouchou-codex-pet) · 作者 @l-yanjunnn | **CC BY 4.0**（须署名） |
| UI 图标 | [lucide](https://lucide.dev) | MIT |
| 壁纸 / K 线 / 特效 / 音效 | 本仓库程序化生成 | MIT（代码） |

游戏内「玩法」与「关于」弹窗亦有署名。

---

## 开源协议

- **代码与程序化资产**：[`MIT License`](LICENSE)
- **宠物素材**：[`CC BY 4.0`](src/assets/pet/LICENSE.txt)（使用、修改、二次创作须署名原作者）

欢迎 Issue / PR：修 bug、加结局、改平衡、做本地化均可。

---

## 部署说明（维护者）

本仓库已连接 **Vercel**，推送 `main` 即自动构建并发布生产环境。

- 项目面板：[vercel.com/.../neon-lever](https://vercel.com/jasontomail-3124s-projects/neon-lever)
- 生产域名：[https://neon-lever.vercel.app](https://neon-lever.vercel.app)
- 配置文件：[`vercel.json`](vercel.json)（Vite 框架、`dist` 输出、SPA rewrite）

本地手动部署：

```bash
npx vercel --prod
```

---

## 致谢

- 玩法机制向经典外汇模拟小品致敬，视觉与叙事为原创霓虹赛博桌面体验  
- 桌宠素材感谢 **@l-yanjunnn**（真猫「臭臭」）  
- 图标来自 Lucide 社区  

---

**别爆仓。或者爆了也没关系——再来一局。**
