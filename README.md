# 数字媒体技术 · 交互视觉实验室

一个纯静态页面，把数字媒体技术专业里四个最核心的概念做成了可以动手拖的实验。

| 模块 | 做了什么 | 技术要点 |
| --- | --- | --- |
| 色彩实验室 | 三个滑块实时换算 HEX / RGB / HSL / OKLCH / CMYK，并算 WCAG 对比度 | computed + 纯函数 |
| 动效实验室 | 四个控制点调 cubic-bezier，曲线和方块运动同源 | SVG + 手写贝塞尔求值 |
| 三维实验室 | 手写旋转矩阵、透视投影、画家算法 | Canvas 2D |
| 声音实验室 | 八个谐波的幅度实时合成为波形 | Canvas 2D |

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
- 页面里没有外部图片、外部字体和第三方脚本，全部图形由 Canvas 和 SVG 实时绘制。
- Canvas 动画只在进入视口时运行，离开视口自动暂停。
