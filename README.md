# 数字媒体技术 · 交互实验收藏

六个可以直接上手的交互实验，全部用 Canvas 和 SVG 实时绘制，没有一张图片。

| 作品 | 做了什么 | 技术要点 |
| --- | --- | --- |
| 光谱棱镜 | 按斯涅尔定律算折射，一束白光被拆成七种颜色 | 向量折射 + 射线求交 |
| 粒子引力场 | 鼠标引力、斥力与点击冲击波 | 粒子系统 + 阻尼 |
| 色彩空间 | 三个滑块实时换算 HEX / RGB / HSL / OKLCH / CMYK | computed + 纯函数 |
| 缓动曲线 | 四个控制点调 cubic-bezier，曲线和方块同源 | SVG + 手写贝塞尔求值 |
| 线框投影 | 手写旋转、透视、深度排序、绘制 | Canvas 2D |
| 谐波合成 | 八根柱子代表八个谐波，实时合成波形 | Canvas 2D |

页面结构：顶部标题区 → 作品卡片网格（每张卡片是一个自动播放的迷你预览）→ 详情演示区（点卡片切换）。

## 本地运行

```bash
npm install
npm run dev      # 开发服务器，默认 http://localhost:5173
npm run build    # 产物输出到 dist/
npm run preview  # 本地预览构建产物
```

## 部署

推送到 `main` 分支后，GitHub Actions 自动构建并发布到 GitHub Pages。
`vite.config.js` 里的 `base: './'` 让产物使用相对路径，项目页放在子目录下也能正常加载。

## 说明

- 技术栈：Vue 3 + Vite，没有用任何 UI 组件库。
- 没有外部图片、外部字体和第三方脚本。
- 每个 Canvas 都用 IntersectionObserver 控制，滚出视口就停掉动画循环。
- 新增作品：在 `src/data/works.js` 加一条数据，在 `src/App.vue` 的 `registry` 里登记组件，
  再在 `WorkPreview.vue` 里加一个迷你预览分支。
