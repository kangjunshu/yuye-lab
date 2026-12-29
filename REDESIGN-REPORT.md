# REDESIGN-REPORT｜YUYE LAB 全站前端视觉重构报告

项目地址：`https://kangjunshu.github.io/yuye-lab/#/`  
GitHub 仓库：`https://github.com/kangjunshu/yuye-lab`  
重构范围：`YUYE LAB` 全站（首页、全部 15 个实验模块、展品详情页、设计规范与维护手册、公共组件与 Design Tokens）

---

## 一、重构目标与核心变化
本次重构围绕「当代编辑设计 / 瑞士排印 / 独立设计工作室」定位，彻底告别了旧版「硬边框卡片网格 + 统一窄右栏表单 + 满屏小字」的工具箱外观，同时 **100% 保留**了原有 15 个实验路由、懒加载架构、IndexedDB 数据存储、PNG/SVG/WebM 导出、跨实验色板联动及 PocketBase 后端适配能力。

主要变更包括：
1. **排版系统全面重建**：建立响应式 `clamp()` 字号阶梯（首页主标题 `42–88px`、实验主标题 `32–58px`、正文锁定 `16–18px`、移动端输入框严格 `>=16px`），彻底消除全站 `<12px` 常规文本。
2. **首页升级为策展型数字画廊**：首屏引入可随指针实时改变构图的「色域实验画布」（联动当前裕野色谱 5 色）；下方按五大策展章节（色彩与视觉、文字与排版、影像与声音、时间与自然、情绪与记忆）采用开放式非对称画册陈列，去除硬边框卡片格与装饰圆点。
3. **接入成熟无障碍开源组件库**：基于 `@radix-ui/react-*`（Slider / Switch / Tabs / Dialog / Collapsible / Popover）+ `react-colorful` + `culori`（精准 OKLCH 与 WCAG 对比度）封装 `src/components/ui/`，完全重塑为 YUYE 编辑视觉皮肤。
4. **差异化实验空间与移动端专属抽屉**：移除旧版顶栏 `swiss-grid-overlay` 网格按钮与冗余小胶囊，为工具型、展陈型、影院型、沉浸阅读型实验匹配各自合理的空间布局（`atelier` / `canvas-first` / `wide` / `cinema`）；`06 一日一帧` 增补可选画幅比例与三分构图辅助线；移动端（`<=860px`）自动将控制面板收纳至吸底 `MobileControlDrawer` 底部抽屉，确保画布始终优先可见。
5. **文档与设计调研落地**：完成 13 个真实可访问设计站点截图研究（见 [`DESIGN-RESEARCH.md`](./DESIGN-RESEARCH.md)）与完整维护手册（见 [`MAINTENANCE.md`](./MAINTENANCE.md)）。

---

## 二、重构前后量化指标对比（Chrome Dev Headless 实测）

| 页面 | 指标 | 重构前（桌面 / 移动） | 重构后（桌面 / 移动） |
|---|---|---:|---:|
| `home` | `h1` 字号 | `66px` / `34px` | **`83.5px` / `42px`** |
| `home` | `<12px` 节点数 | `14` / `14` | **`0` / `0`** |
| `home` | 四边边框盒数 | `27` / `27` | **`4` / `4`** |
| `chromat` | `h1` 字号 | `38px` / `26px` | **`58px` / `32px`** |
| `chromat` | `<12px` 节点数 | `27` / `27` | **`0` / `0`** |
| `chromat` | 四边边框盒数 | `27` / `27` | **`5` / `5`** |
| `weather` | 移动端 `<44px` 触控点 | `34` | **`0`** |
| `emotion` | 移动端 `<44px` 触控点 | `35` | **`0`** |
| `emotion` | `<12px` 节点数 | `14` / `14` | **`0` / `0`** |
| `lost` | `<12px` 节点数 | `17` / `17` | **`0` / `0`** |
| `lost` | 移动端 `<44px` 触控点 | `22` | **`0`** |
| `lost-detail` | 桌面 `h1` 字号 | `38px` | **`38px`（独立阅读页，无重复页头）** |
| **全站 18 路由** | `<16px` 表单输入框 | 多达 `15` 处 | **`0` 处** |
| **全站 18 路由** | 控制台错误数 | `0` | **`0`** |

> 最终一轮微调已将 `home` 移动端仅剩的 `1` 个 `36px` 文字链接升至 `44px`、`lost-detail` 移动端 `h1` 升至 `30px`、`manual` 色板调整为规整 `3×2` 网格。

---

## 三、关键页面重构前后截图对比

### 3.1 首页（桌面端 & 移动端 & 深色模式）
| 重构前 | 重构后 |
|---|---|
| ![首页重构前](./docs/audit/before/home-desktop.png) | ![首页重构后](./docs/audit/after/home-desktop.png) |
| ![首页移动重构前](./docs/audit/before/home-mobile.png) | ![首页移动重构后](./docs/audit/after/home-mobile.png) |

深色模式与完整策展目录：
![首页深色模式](./docs/audit/after/home-desktop-dark.png)
![首页完整目录](./docs/audit/after/home-desktop-full.png)

### 3.2 01 裕野色谱（中性工作区 + 单行精准 OKLCH）
| 重构前 | 重构后 |
|---|---|
| ![色谱重构前](./docs/audit/before/chromat-desktop.png) | ![色谱重构后](./docs/audit/after/chromat-desktop.png) |

### 3.3 15 失物招领处（无边框博物馆图录 & 独立展品阅读页）
| 重构前 | 重构后 |
|---|---|
| ![失物索引重构前](./docs/audit/before/lost-desktop.png) | ![失物索引重构后](./docs/audit/after/lost-desktop.png) |
| ![失物详情重构前](./docs/audit/before/lost-detail-desktop.png) | ![失物详情重构后](./docs/audit/after/lost-detail-desktop.png) |

### 3.4 13 文字的天气（移动端画布优先 + Bottom Sheet 底部抽屉）
| 重构前（长滑块墙） | 重构后（画布优先） | 底部抽屉展开 |
|---|---|---|
| ![天气移动前](./docs/audit/before/weather-mobile.png) | ![天气移动后](./docs/audit/after/weather-mobile.png) | ![底部抽屉](./docs/audit/after/weather-mobile-drawer.png) |

### 3.5 14 情绪印刷厂 & 手册
| 情绪印刷厂（重构前） | 情绪印刷厂（重构后） |
|---|---|
| ![情绪重构前](./docs/audit/before/emotion-desktop.png) | ![情绪重构后](./docs/audit/after/emotion-desktop.png) |

---

## 四、多视口溢出与交互冒烟测试结果

### 4.1 7 视口横向溢出检测（`home / chromat / weather / emotion / lost`）
| 视口宽度 | 结果 |
|---|---|
| `375px` | 全部无溢出 ✅ |
| `390px` | 全部无溢出 ✅ |
| `430px` | 全部无溢出 ✅ |
| `768px` | 全部无溢出 ✅ |
| `1024px` | 全部无溢出 ✅ |
| `1440px` | 全部无溢出 ✅ |
| `1920px` | 全部无溢出 ✅ |

### 4.2 交互冒烟测试
- 全局搜索弹层（`Radix Dialog`）：打开正常，检索全部 15 件实验 ✅
- 首页策展章节筛选：点击「色彩与视觉」精准筛选出 3 件作品 ✅
- 移动端底部控制抽屉（`weather`）：点击触发后平滑拉起参数面板 ✅
- 自托管字体：`Tall`、`DM`、`IBM Plex Sans`、`Yuye Text SC` 全部加载成功 ✅
- 运行时控制台错误：`0` ✅

---

## 五、类型检查与构建结果
- `npm run typecheck`（`tsc -b`）：**0 错误通过**
- `npm run build`（`vite build`）：**约 1.15s–1.40s 完成**，全部 15 个实验模块均保持独立懒加载分包，`culori` 与 `react-colorful` 仅在进入 `01 Chromat` 时按需下载。

---

## 六、v2.1 更新：与个人主页（`kangjs.cc`）全面视觉统一
根据反馈，已彻底弃用 v2.0 暖米白纸纹配色，全面对齐个人主页设计语言：
- **色彩**：`#FFFFFF` 纯白背景（深色 `#141414`）、`#FBFBFB` 卡片、`#F6F7F9` 柔和冷灰、`#11161D` 石板墨、`hsl(207 90% 54%)` 裕野标志天蓝。
- **结构与组件**：双层渐进磨砂玻璃顶栏、圆形液态玻璃工具按钮、胶囊分段页签、带 `<sup>` 计数筛选条、`17px / 19px / 26px` 圆角卡片与 `.horizon` 页脚目录卡；首页首屏替换为清透天蓝呼吸光晕，彻底消除硬块感。
- **修复细节**：修复 `01 Chromat` 主色带宽度溢出问题（改为全宽 5 列等分 + 底部信息栏，完整展示全部 5 色与 OKLCH），修复首页 `影像与声音` 4 张卡布局为对称 `2×2`，优化手机端 `YUYE LAB` 与 `裕野设计实验室` 自然分行。

---

## 七、v3.0 更新：Unseen Studio × React Bits × GSAP 暗黑 WebGL2 工作室
根据最新反馈，全站升级为默认暗黑曜石（`#050609`）+ 烟熏玻璃 + 实时 WebGL2 交互体验：
- **集成 23 个 `reactbits.dev` 官方零依赖组件**（源码自 `DavidHDev/react-bits` 引入 `src/components/reactbits/`）：
  - **17 个独立懒加载背景着色器**：首页（`Aurora`）、01–15 全部实验各自独占一个不同的实时着色器（`Iridescence` / `DotGrid` / `Dither` / `LightPillar` / `Silk` / `LightRays` / `SoftAurora` / `SideRays` / `MagicRings` / `Threads` / `RippleGrid` / `Prism` / `Galaxy` / `Plasma` / `DarkVeil`）以及规范手册（`Topography`）。
  - **6 个共享交互与光效组件**：`ClickSpark`、`SpotlightCard`、`BorderGlow`、`ShinyText`、`Magnet`、`StarBorder`。
- **GSAP + Lenis 动效编排**：全站切换流畅入场转场、首页与实验页 `ScrollTrigger` / 阶梯显现，以及 `StudioShell` 新增「纯享背景」按钮一键淡出面板交互全屏着色器。
- **验证结果**：`npm run typecheck` 与 `npm run build` 0 错误通过；17 个着色器全部按需分包；无头 Chrome Dev 遍历 18 个路由与 7 档视口（`375px`–`1920px`）均 `hasCanvas: true`、`fallback: false`、`0` 控制台错误、`0` 横向溢出。
