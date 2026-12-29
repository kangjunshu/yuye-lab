# 新增实验开发指南

YUYE LAB 采用模块注册机制，新增一个实验仅需三步：

## 1. 创建实验组件
在 `src/labs/` 下新建例如 `NewLab.tsx`，复用 `<StudioShell id="new-lab">` 获得统一顶栏、返回目录、上下页翻页以及可选 `<PaletteSyncBar />` 色谱联动。

## 2. 注册到 `src/registry.ts`
在 `EXPERIMENTS` 数组末尾追加：
```ts
{
  id: 'new-lab',
  num: '16',
  slug: 'new-lab',
  title: '新实验名称',
  category: '构成与尺度',
  accent: '#1F4068',
  summary: '一句话说明功能，不堆砌形容词。',
  paletteLinked: true,
}
```
然后在 `src/components/LiveCovers.tsx` 的 `switch (id)` 中添加一个能体现功能的动态封面。

## 3. 在 `src/App.tsx` 挂载懒加载路由
```tsx
const NewLab = lazy(() => import('./labs/NewLab').then(m => ({ default: m.NewLab })))
// renderPage() 内增加:
if (path === '/new-lab') return <NewLab />
```
执行 `npm run typecheck && npm run build` 即可完成构建。
