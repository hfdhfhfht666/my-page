// 数字媒体技术专业在学的六块内容。数据单独放一个文件，组件只负责画。
export const modules = [
  {
    id: '01',
    zh: '图形学与渲染',
    en: 'Computer Graphics',
    desc: '光栅化、网格、坐标变换、着色器管线。屏幕上每一个像素，都是矩阵乘出来的结果。',
    tags: ['WebGL', 'Shader', '光栅化'],
  },
  {
    id: '02',
    zh: '色彩科学',
    en: 'Color Science',
    desc: '从 sRGB 到 OKLCH：同一个「红」在不同设备、不同光照下为什么不一样。',
    tags: ['sRGB', 'OKLCH', '色域'],
  },
  {
    id: '03',
    zh: '动画与时间线',
    en: 'Motion & Timeline',
    desc: '关键帧、缓动曲线、帧率预算。静止的画面靠时间轴产生「运动」的错觉。',
    tags: ['关键帧', '缓动', '60fps'],
  },
  {
    id: '04',
    zh: '音频与信号',
    en: 'Audio & Signal',
    desc: '采样、量化、频谱分析。声音本质上是一条可以画出来的波形。',
    tags: ['采样率', 'FFT', '频谱'],
  },
  {
    id: '05',
    zh: '交互设计',
    en: 'Interaction Design',
    desc: '从输入到反馈的闭环。按钮为什么要在 100 毫秒内给出响应，可访问性为什么是硬指标。',
    tags: ['反馈', '可用性', 'WCAG'],
  },
  {
    id: '06',
    zh: '影像与后期',
    en: 'Video & Post',
    desc: '剪辑节奏、调色、合成。把零散素材重新组织成一条有呼吸感的叙事。',
    tags: ['剪辑', '调色', '合成'],
  },
]
