# MAINTENANCE｜YUYE LAB 维护与扩展手册

本手册说明如何在不破坏既有审美与工程结构的前提下，持续维护和扩展 **YUYE LAB**。  
相关规范：[`DESIGN-SYSTEM.md`](./DESIGN-SYSTEM.md) · [`BEFORE-AUDIT.md`](./BEFORE-AUDIT.md) · [`DESIGN-RESEARCH.md`](./DESIGN-RESEARCH.md) · [`REDESIGN-REPORT.md`](./REDESIGN-REPORT.md)

---

## 1. 如何新增一个实验
1. 在 `src/labs/` 新建 `<Name>Lab.tsx`，导出具名组件 `export function <Name>Lab()`。
2. 包裹 `<StudioShell id="<id>" variant="atelier | canvas-first | wide | cinema" controls={...} guide={...}>`，让画布占据视觉重心、次要参数折叠进 `<Collapsible>`、移动端自动收纳进底部抽屉。
3. 在 `src/registry.ts` 的 `EXPERIMENTS` 数组中注册 `id`、`num`、`slug`、`title`、`group`（所属五大策展章节）、`accent`、`summary` 与 `span`。
4. 在 `src/App.tsx` 使用 `React.lazy(() => import('./labs/<Name>Lab').then(...))` 按需加载并添加 Hash 路由分支，**严禁在首页一次性引入大型依赖**。
5. 在 `src/components/LiveCovers.tsx` 补充对应的真实动态封面组件（注意封面内文字同样不低于 `12px`）。

## 2. 如何使用统一字体与字号
所有字体均自托管于 `public/fonts/`，在 `index.html` 中使用相对路径 `./fonts/...` 声明：
- `--font-brand`（`Tall`）：仅用于 `YUYE LAB` / `YUYE HOME` 等品牌标识，保留右上角蓝点。
- `--font-num`（`DM` + `tabular-nums`）：编号、日期、实时时钟、滑块数值。
- `--font-sans`（`IBM Plex Sans` + `Yuye Text SC`）：界面与正文。
- `--font-serif`（`Songti SC` / `Noto Serif SC`）：文学标题、展品详情与海报正文。

字号一律调用 `src/styles/tokens.css` 变量：
- 首屏主标题 `--text-hero`、页面标题 `--text-page`、章节标题 `--text-section`、模块标题 `--text-module`
- 正文 `--text-body`（`16–18px`）、控件与导航 `--text-ui`（`15–15.5px`）、输入框 `--text-input`（`16px`）
- 辅助信息 `--text-helper`（`13.5px`）、最底层元数据 `--text-meta`（`13px`）

## 3. 如何组织标题、正文与辅助说明
- 每页仅保留一个 `<h1>` 作为视觉锚点，层级遵循「主标题 → 简短说明（最多两行）→ 核心实验舞台 → 次级操作」。
- **不要**在标题、编号、分类、英文标签和多个按钮之间紧密堆叠。
- 英文仅用于品牌标识（`YUYE LAB`）及必要色值/技术缩写（`OKLCH`、`HEX`、`SVG`），拒绝装饰性英文小字。

## 4. 如何使用网格与间距
- 全局页面宽 `--max-page: 1380px`，长文阅读区 `--max-reading: 740px`（如手册与失物详情）。
- 间距严格取自 `--sp-1 (4px)`、`--sp-2 (8px)`、`--sp-3 (12px)`、`--sp-4 (16px)`、`--sp-6 (24px)`、`--sp-8 (32px)`、`--sp-12 (48px)`、`--sp-16 (64px)`、`--sp-24 (96px)`。
- 桌面采用 12 列 CSS Grid（`plate-feature` 12、`plate-wide` 7、`plate-narrow` 5、`plate-half` 6、`plate-third` 4），平板自动降为双栏，手机单栏。
- **不再使用全屏装饰性网格叠加层**（`swiss-grid-overlay` 已移除）。

## 5. 如何添加新的公共组件
- 基础交互优先复用已安装的 Radix UI 无障碍原语（`@radix-ui/react-slider`、`tabs`、`dialog`、`collapsible`、`popover`、`switch`），新组件统一放于 `src/components/ui/`。
- **禁止直接暴露组件库默认主题**，所有圆角、边框、颜色与字号必须映射 `tokens.css` 变量。
- 色彩科学计算统一使用 `src/utils/color.ts`（底层封装 `culori`），禁止手写近似公式。

## 6. 如何使用动效
- 时长标准：微交互 `150ms`、普通过渡 `260ms`、弹层展开 `380ms`，缓动统一 `var(--ease)`。
- 严禁逐字飞入、全站卡片统一悬浮、滚动劫持或延迟主操作。
- 所有 `requestAnimationFrame` 动画与 GSAP 动效**必须检测** `matchMedia('(prefers-reduced-motion:reduce)').matches` 并优雅降级为静止态；离开实验页时必须在 `useEffect` cleanup 中取消 `raf`、定时器与 `AudioContext`。

## 7. 如何适配移动端
- 所有实验页只要通过 `StudioShell` 的 `controls` prop 传入控件，在 `<= 860px` 时会自动渲染吸底操作栏与 `MobileControlDrawer` 底部抽屉，确保画布始终优先可见。
- 交互按钮、分段选择与图标命中区不小于 `44×44px`。
- 所有输入框、下拉框与多行文本字号保持 `>= 16px`，避免 iOS Safari 自动放大。
- 固定底栏必须包含 `env(safe-area-inset-bottom, 0px)`；全站禁止出现横向滚动溢出。

## 8. 如何保存与导出实验结果
- **本地持久化**：使用 `src/db/labDb.ts` 中的 Dexie IndexedDB（`emotionPrints`、`lostItems`、`diaryFrames`、`fictionalBooks`），**升级表结构时必须递增 `this.version(n)`，禁止清空已有用户数据**。
- **色板联动状态**：存于 `localStorage`（`yuyeLabActivePalette`、`yuyeLabFavorites`、`yuyeLabCustomPalettes`、`yuyeLabMode`）。
- **导出工具**：统一调用 `src/utils/export.ts` 中的 `downloadCanvasPng`、`downloadSvgString`、`exportElementPng` 与 `recordCanvasClip`。

## 9. 本地开发与部署
```bash
npm install
npm run dev        # 本地开发预览
npm run typecheck  # TypeScript 类型检查
npm run build      # 生产打包至 dist/
```
- **GitHub Pages**：推送 `main` 后由 `.github/workflows/deploy.yml` 自动构建部署。因使用 `base: './'` 与 Hash 路由，子路径与刷新完全兼容。
- **Ubuntu + 宝塔面板**：将 `dist/` 上传至宝塔新建静态站点根目录并开启 HTTPS 即可，无需额外 Nginx Rewrite 规则。
- **《失物招领处》多人后端（可选）**：同机部署单文件开源服务 PocketBase（`127.0.0.1:8090`），通过宝塔反代并配置集合 `lost_items`（公开读取 `status = 'published'`、允许匿名创建、仅管理员审核更新），再以 `VITE_POCKETBASE_URL=https://你的接口域名 npm run build` 重新打包上传。

## 10. 后续修改必须遵守的视觉红线
1. 禁止出现 `< 12px` 的常规可见文本。
2. 禁止将正常正文缩小为 `13px` 或降为低对比浅灰。
3. 禁止卡片套卡片或给每个区块强行加四周硬边框。
4. 禁止移动端跳过底部抽屉、重新堆叠长滑块墙。
5. 禁止自动播放任何音频。
6. 禁止未经真实浏览器截图检查（含桌面端 `1440px` 与移动端 `390px`）就上线发布。
