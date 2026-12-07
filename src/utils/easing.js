// cubic-bezier(x1, y1, x2, y2) 求值：CSS 里所有缓动的底层都是这条曲线。
// 原理是「反解」：给定时间进度 x，用牛顿迭代 + 二分找出对应的参数 t，再算出 y。
// 这样写出来的曲线和浏览器里的 cubic-bezier 完全一致。

export function cubicBezier(x1, y1, x2, y2) {
  const cx = 3 * x1
  const bx = 3 * (x2 - x1) - cx
  const ax = 1 - cx - bx
  const cy = 3 * y1
  const by = 3 * (y2 - y1) - cy
  const ay = 1 - cy - by

  const sampleX = (t) => ((ax * t + bx) * t + cx) * t
  const sampleY = (t) => ((ay * t + by) * t + cy) * t
  const sampleDX = (t) => (3 * ax * t + 2 * bx) * t + cx

  const solveX = (x) => {
    let t = x
    for (let i = 0; i < 8; i++) {
      const dx = sampleX(t) - x
      if (Math.abs(dx) < 1e-6) return t
      const d = sampleDX(t)
      if (Math.abs(d) < 1e-6) break
      t -= dx / d
    }
    let lo = 0
    let hi = 1
    t = x
    for (let i = 0; i < 24; i++) {
      const v = sampleX(t)
      if (Math.abs(v - x) < 1e-6) break
      if (x > v) lo = t
      else hi = t
      t = (lo + hi) / 2
    }
    return t
  }

  return (x) => {
    if (x <= 0) return 0
    if (x >= 1) return 1
    return sampleY(solveX(x))
  }
}

export const EASINGS = [
  { id: 'linear', name: 'linear', label: '匀速', p: [0, 0, 1, 1], note: '没有加速度，机械感最强，几乎不用在界面上' },
  { id: 'easeOut', name: 'ease-out', label: '减速进场', p: [0.16, 1, 0.3, 1], note: '先快后慢，元素出现时最常用' },
  { id: 'easeInOut', name: 'ease-in-out', label: '缓入缓出', p: [0.65, 0, 0.35, 1], note: '两头慢中间快，适合位移和缩放' },
  { id: 'back', name: 'back', label: '回弹过冲', p: [0.34, 1.56, 0.64, 1], note: '先冲过头再弹回来，带一点弹性' },
  { id: 'expo', name: 'expo', label: '指数爆发', p: [0.7, 0, 0.84, 0], note: '几乎瞬间加速，冲击感最强' },
]

export function bezierCss(p) {
  return 'cubic-bezier(' + p.map((n) => +n.toFixed(2)).join(', ') + ')'
}
