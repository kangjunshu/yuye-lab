# DESIGN-SYSTEM｜YUYE LAB 统一设计规范（与个人主页完全对齐）

版本：2.1（主站统一版）  
参照基准：`https://kangjs.cc/`（`kangjunshu.github.io/yuye.css` 与 `home-type.css`）  
核心文件：[`src/styles/tokens.css`](./src/styles/tokens.css) · [`src/styles/lab.css`](./src/styles/lab.css) · [`src/components/ui/`](./src/components/ui/)

---

## 一、色彩体系（100% 沿用个人主页）

| Token | 浅色模式 | 深色模式 | 用途 |
|---|---|---|---|
| `--paper` / `--bg` | `#FFFFFF` | `#141414` | 主页面纯净背景（无噪点纸纹） |
| `--surface` | `#FBFBFB` | `#191A1C` | 卡片、面板、抽屉与目录卡底色 |
| `--soft` | `#F6F7F9` | `#1D1D1E` | 柔和冷灰垫底、胶囊激活态、中性工作区 |
| `--ink` | `#11161D` | `#EDEDEE` | 主标题与正文 |
| `--ink-secondary` | `#47505C` | `#C5C7CC` | 次级正文与控件标签 |
| `--muted` | `#636C78` | `#ABABAF` | 编号、时间戳、英文辅助标 |
| `--line` | `#121C2C14` | `#FFFFFF16` | 极淡冷灰边线 |
| `--blue` / `--accent` | `hsl(207 90% 54%)` | `color-mix(in srgb, var(--blue), white 26%)` | 裕野标志天蓝、主按钮、滑块与外链箭头 |

---

## 二、版心、圆角与标志性组件
- **版心宽度 `--col`**：默认 `min(89%, 934px)`；`1400px+` 超宽屏按主页规则平滑扩展至 `1480px`；移动端 `89%`。
- **圆角体系**：展品卡片 `17px`、容器面板 `19px`、缩略预览 `10–12px`、页脚 `.horizon` 目录卡 `26px`、按钮/页签/筛选条 `999px` 胶囊、顶栏工具按钮 `50%` 圆形。
- **双层渐进磨砂顶栏**：复用主页 `.nav-blur`（`blur(2px)` + `blur(20px) saturate(140%)`），无硬底边框线。
- **章节标题 `yuye-h2`**：与主页 `h2` 保持一致（桌面 `29px` / 移动 `24px`，`font-weight: 500`，`letter-spacing: 0.052em`，`-webkit-text-stroke: 0.15px currentColor`，左侧天蓝 `↗` 图标，右侧淡灰大写英文小标）。
- **字体**：品牌 `Tall`（带天蓝发光圆点），数字 `DM`（`tabular-nums`），正文与界面 `IBM Plex Sans` + `Yuye Text SC` + `PingFang SC`。
- **无障碍原语 (`src/components/ui/`)**：基于 Radix UI（`Slider`、`Switch`、`Tabs`、`Collapsible`、`Popover`、`Dialog`）+ `react-colorful` + `culori` 封装并全面适配主页天蓝胶囊视觉；移动端自动切换 `MobileControlDrawer` 圆角底部抽屉。
