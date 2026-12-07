// 作品清单：卡片网格和详情区都读这一份数据。
// 想加作品，就在这里加一条，再在 App.vue 的组件映射里登记它。
export const works = [
  {
    id: 'prism',
    title: '光谱棱镜',
    en: 'Prism Dispersion',
    tags: ['光学', 'Canvas 2D'],
    desc: '一束白光穿过棱镜，被拆成七种颜色。拖动入射角，看折射率如何决定每种颜色偏折多少。',
    hint: '拖滑块改变入射角和色散强度，也可以直接在画面上拖动光线。',
  },
  {
    id: 'particles',
    title: '粒子引力场',
    en: 'Particle Field',
    tags: ['图形学', '物理模拟'],
    desc: '几百个粒子在鼠标的引力下聚拢、散开。点击画面会炸开一圈冲击波。',
    hint: '移动鼠标牵引粒子，点击任意位置释放冲击波。',
  },
  {
    id: 'color',
    title: '色彩空间',
    en: 'Color Space',
    tags: ['色彩科学', '实时换算'],
    desc: '同一个颜色，在 HEX、RGB、HSL、OKLCH、CMYK 五种坐标系里是五个不同的数。',
    hint: '拖动三个滑块，或点色块切换；点任意一行可以复制。',
  },
  {
    id: 'easing',
    title: '缓动曲线',
    en: 'Easing Curve',
    tags: ['动效', 'SVG'],
    desc: '动画的手感几乎全由这条曲线决定。四个控制点一动，曲线和方块的运动同时改变。',
    hint: '点预设切换，或拖动 x1 y1 x2 y2 四个控制点。',
  },
  {
    id: 'solid',
    title: '线框投影',
    en: 'Wireframe Projection',
    tags: ['三维', 'Canvas 2D'],
    desc: '手写一遍三维渲染的最小流程：旋转、透视、深度排序、绘制，没有用任何 3D 库。',
    hint: '按住拖拽可以手动旋转，切换形体看顶点和面的数量变化。',
  },
  {
    id: 'wave',
    title: '谐波合成',
    en: 'Harmonic Synthesis',
    tags: ['音频', '信号'],
    desc: '任何周期波形都能拆成若干正弦波。八根柱子就是八个谐波，波形由它们实时相加得到。',
    hint: '直接拖动画面下方的柱子，改变每个谐波的幅度。',
  },
]
