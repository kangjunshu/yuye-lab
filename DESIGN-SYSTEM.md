# DESIGN-SYSTEM｜YUYE LAB 统一设计规范

版本：2.0（全站视觉重构版）  
核心文件：[`src/styles/tokens.css`](./src/styles/tokens.css) · [`src/styles/lab.css`](./src/styles/lab.css) · [`src/components/ui/`](./src/components/ui/)

---

## 一、设计气质与基本原则
- **关键词**：当代编辑设计（Contemporary Editorial）、瑞士排印（Swiss Typography）、独立设计工作室、克制、舒展、精致。
- **宁可少，不可土**：极简不等于简陋；高级感绝不靠小字、浅灰低对比和无意义英文标签制造。
- **拒绝卡片堆叠**：优先用字号对比、对齐、留白与极细水平分割线建立层级，严禁卡片套卡片。
- **画布绝对优先**：每个实验页以核心交互画布或作品内容为唯一视觉重心，次要参数折叠收纳，移动端自动进入底部抽屉（Bottom Sheet）。

---

## 二、色彩体系（WCAG AA 对比度校核）

| Token | 浅色纸面 | 深色墨面 | 用途 |
|---|---|---|---|
| `--bg` | `#F7F6F2` | `#121315` | 全局暖米白 / 深墨背景 |
| `--surface` | `#FCFBF8` | `#181A1E` | 局部内容承托面、抽屉、浮层 |
| `--surface-subtle` | `#EFECE6` | `#202329` | 柔和悬停反馈、次级垫底 |
| `--neutral-stage` | `#EFEEEC` | `#1B1B1B` | **色谱专用中性工作区**，隔离暖色底纸避免色彩误判 |
| `--ink` | `#202020` | `#ECEAE3` | 主标题、核心正文（对比度 > 14:1） |
| `--ink-secondary` | `#52524F` | `#B4B2AA` | 次级正文、导航、标签（对比度 > 7:1） |
| `--ink-muted` | `#6E6E69` | `#8E8C84` | 编号、辅助说明（对比度 >= 4.7:1） |
| `--border` | `#E3E1DB` | `#2B2E35` | 极细水平分割线 |
| `--border-strong` | `#C9C5BC` | `#414651` | 输入框边界、按钮轮廓 |
| `--brand` | `#1F4A73` | `#84B0DC` | 克制品牌深蓝，用于选中态与关键交互强调 |
| `--dot` | `#1E90F0` | `#1E90F0` | YUYE 标志右上角识别蓝点 |

> 全局叠印一层极轻纸纹噪声（浅色 `opacity: 0.022`，深色 `0.028`），保留印刷温度但不影响阅读。

---

## 三、响应式字号与中文排版规范

所有字体均自托管于 `public/fonts/`（相对路径 `./fonts/` 声明于 `index.html`，同时兼容 GitHub Pages 子路径与独立域名根目录）：
- 品牌标志：`--font-brand`（`Tall`，保留细长体与右上角蓝点）
- 数字编号：`--font-num`（`DM` + `tabular-nums` 等宽对齐）
- 正文界面：`--font-sans`（`IBM Plex Sans` + `Yuye Text SC` + `PingFang SC`）
- 文学标题：`--font-serif`（`Songti SC` / `Noto Serif SC`）

| 层级 Token | CSS 定义 | 桌面实测范围 | 移动实测范围 | 行高 |
|---|---|---|---|---|
| `--text-hero` | `clamp(42px, 5.8vw, 88px)` | 64–88px | 42–56px | `1.08` |
| `--text-page` | `clamp(32px, 4.1vw, 58px)` | 44–58px | 32–42px | `1.12` |
| `--text-section` | `clamp(26px, 2.5vw, 38px)` | 32–38px | 26–32px | `1.22` |
| `--text-module` | `clamp(22px, 1.8vw, 26px)` | 22–26px | 22–24px | `1.28` |
| `--text-body` | `clamp(16px, 1.05vw, 18px)` | 16–18px | 16px | `1.75`（长文 `1.88`） |
| `--text-ui` | `15px`（移动 `15.5px`） | 15px | 15.5px | — |
| `--text-input` | `16px` | 16px | **>= 16px**（防 iOS 自动放大） | `1.5` |
| `--text-helper` | `13.5px` | 13.5px | 13.5px | `1.5` |
| `--text-meta` | `13px` | 13px | 13px | — |

**铁律**：全站常规可见文本严禁低于 `12px`，禁止把正文缩成辅助说明字号，避免无意义中英文标签堆叠。

---

## 四、网格、间距与内容宽度
- **4px / 8px 间距阶梯**：`4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 / 96px`（对应 `--sp-1` 至 `--sp-24`）。
- **页面容器**：`--max-page: 1380px`，左右边距随视口自动留白；阅读型正文区锁定 `--max-reading: 740px`。
- **网格对齐**：桌面端 12 列（`plate-feature` 12、`plate-wide` 7、`plate-narrow` 5、`plate-half` 6、`plate-third` 4），平板端自动折为双栏，移动端单栏。
- **不再默认展示全屏装饰网格线**（已移除旧版 `swiss-grid-overlay` 及其顶栏切换按钮）。

---

## 五、公共交互组件（基于 Radix UI 重塑外观）

位于 `src/components/ui/`：
- `Slider.tsx`：无障碍细轨滑块（数值 `tabular-nums` 右对齐，大触控圆点）。
- `Switch.tsx`：二元状态开关（44×24px 药丸轨道）。
- `Tabs.tsx`：编辑式下划线页签（取代黑底方框）。
- `Collapsible.tsx`：折叠面板（收起「高级参数」与「使用说明」）。
- `ColorPickerPopover.tsx`：基于 `react-colorful` 的轻盈取色浮层。
- `MobileControlDrawer.tsx`：移动端（`<=860px`）吸底操作条 + Bottom Sheet 底部抽屉，支持安全区 `env(safe-area-inset-bottom)`，确保画布始终优先可见。

---

## 六、动效与无障碍规范
- **微交互**（悬停、按压、聚焦）：`150ms cubic-bezier(0.22, 1, 0.36, 1)`
- **普通过渡**（抽屉、标签、卡片微抬）：`260ms`
- **弹层展开 / 页面进入**：`380ms`
- **克制原则**：不做逐字飞入、无差别悬浮或滚动劫持；全局尊重 `prefers-reduced-motion: reduce`。
- **音频隐私**：《人间白噪音》《声形》《失物招领处》所有环境声必须由用户主动点击播放，**严禁自动播放**。
- **移动端触控**：核心交互按钮、导航项与分段按钮均保证 `>= 44×44px` 命中区。
