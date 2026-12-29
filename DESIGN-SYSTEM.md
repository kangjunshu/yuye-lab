# DESIGN-SYSTEM｜YUYE LAB v3.0 设计规范（Unseen × React Bits × GSAP）

版本：3.0（暗黑曜石 WebGL2 工作室版）  
技术基石：`React 19` + `GSAP + ScrollTrigger` + `Lenis` + `reactbits.dev` 官方 23 个零依赖开源组件  
核心文件：[`src/styles/tokens.css`](./src/styles/tokens.css) · [`src/styles/lab.css`](./src/styles/lab.css) · [`src/components/ExperimentBackdrop.tsx`](./src/components/ExperimentBackdrop.tsx) · [`src/components/reactbits/`](./src/components/reactbits/)

---

## 一、默认暗黑曜石与烟熏玻璃色彩体系

| Token | 深色模式（默认） | 浅色模式（可选） | 用途 |
|---|---|---|---|
| `--paper` / `--bg` | `#050609` | `#F3F6FA` | 曜石底空 / 浅色柔雾底 |
| `--surface` | `rgba(13, 16, 24, 0.66)` | `rgba(255, 255, 255, 0.72)` | 半透明烟熏玻璃容器 |
| `--soft` | `rgba(255, 255, 255, 0.055)` | `rgba(17, 22, 29, 0.055)` | 胶囊底衬与次级填充 |
| `--ink` | `#F2F5FA` | `#0F141B` | 冷白主墨 / 深石板墨 |
| `--ink-secondary` | `#A9B4C4` | `#3E4856` | 次级正文与控件标签 |
| `--muted` | `#8490A4` | `#5F6B7A` | 编号、时间与英文铭文 |
| `--line` | `rgba(255, 255, 255, 0.11)` | `rgba(15, 20, 27, 0.10)` | 极细玻璃边线 |
| `--blue` / `--accent` | `#38A5FF` | `#2293F2` | 裕野天蓝高光与光点 |

---

## 二、17 个独立官方 React Bits 着色器映射
每个页面仅挂载当前路由对应的单一着色器并通过 `React.lazy()` 独立分包：
- 首页（`/`）：`Aurora`
- 01 `chromat`：`Iridescence`（实时联动当前裕野色谱主色）
- 02 `kerning`：`DotGrid`
- 03 `darkroom`：`Dither`
- 04 `hours`：`LightPillar`
- 05 `preface`：`Silk`
- 06 `frames`：`LightRays`
- 07 `ambient`：`SoftAurora`
- 08 `credits`：`SideRays`
- 09 `soundform`：`MagicRings`
- 10 `wind`：`Threads`
- 11 `pattern`：`RippleGrid`
- 12 `format`：`Prism`
- 13 `weather`：`Galaxy`
- 14 `emotion`：`Plasma`
- 15 `lost`：`DarkVeil`
- 规范手册（`/manual`）：`Topography`

---

## 三、6 个共享交互与动效组件
- `ClickSpark`：全局点击粒子火花反馈
- `SpotlightCard`：首页 15 张展品卡的专属主题色聚光灯边缘
- `BorderGlow`：首页色谱主卡的动态边框辉光
- `ShinyText`：首页副标与每个实验页的 `RB · ShaderName` 流光铭牌
- `Magnet`：首页 CTA 按钮磁吸交互
- `StarBorder`：主按钮流光星轨边框
- **GSAP + Lenis**：`Lenis` 与 `ScrollTrigger` 帧率同步，路由切换 blur/lift 转场，实验页提供「纯享背景」一键淡出面板欣赏并互动全屏着色器。
