# 维护与部署手册（GitHub Pages + Ubuntu / 宝塔）

## 1. 本地开发与构建
```bash
npm install
npm run dev       # 本地预览
npm run typecheck # 类型检查
npm run build     # 打包输出到 dist/
```

## 2. GitHub Pages 自动部署
仓库内置 `.github/workflows/deploy.yml`，推送 `main` 后自动执行 `typecheck && build` 并部署到 `https://kangjunshu.github.io/yuye-lab/`。因 `vite.config.ts` 使用 `base: './'` 且采用 Hash 路由，子路径下刷新与资源加载完全兼容。

## 3. 部署至 Ubuntu + 宝塔面板（Nginx）
1. 在宝塔面板新建静态站点（例如 `lab.kangjs.cc`），申请 Let's Encrypt SSL 并开启强制 HTTPS。
2. 本地执行 `npm run build`，将 `dist/` 内所有文件上传至宝塔站点根目录。
3. 无需额外服务端 Rewrite 规则，Hash 路由刷新即用。

## 4. 为《失物招领处》启用真实多人匿名投稿与人工审核（PocketBase）
项目默认使用浏览器本地 IndexedDB（`dexie`）运行；如需跨设备公开征集与审核：
1. 在 Ubuntu 下载并启动单文件 Go 后端 **PocketBase**（监听 `127.0.0.1:8090`），参考 systemd 守护。
2. 在宝塔为 `api.lab.kangjs.cc` 配置 Nginx 反向代理至 `http://127.0.0.1:8090`，并对 `POST /api/collections/lost_items/records` 配置 `limit_req` 限流防刷。
3. 在 PocketBase 后台创建集合 `lost_items`，字段：`code`, `title`, `category`, `lostDate`, `lostPlace`, `description`, `soundCue`, `image`, `status`（默认 `pending`）。
   - List / View 规则：`status = 'published'`
   - Create 规则：`""`（允许匿名投稿）
   - Update / Delete 规则：仅管理员
4. 本地打包时传入环境变量并重新部署静态资源：
   ```bash
   VITE_POCKETBASE_URL=https://api.lab.kangjs.cc npm run build
   ```
