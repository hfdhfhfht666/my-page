import { onMounted, onBeforeUnmount } from 'vue'

// 滚动入场：元素进入视口后加 .in 类。
// 注意：入场动画只动 opacity 和 transform，这两样由合成器处理，不触发重排。
//
// 兜底一共三层，因为「元素停在 opacity: 0」是个很难看出来的坑：
// 元素一旦没被观察到就永远不可见，而卡片是占着位置消失的，
// 滚动过程中很容易误以为是页面没加载出来。
//
//  1. IntersectionObserver，阈值 0.01、rootMargin 归零 —— 正常情况靠它。
//  2. scroll 事件里用 getBoundingClientRect 直接判断 —— 补 IO 漏掉的。
//  3. 定时器每 250ms 补查一次 —— 滚动太快时 scroll 事件本身也会被节流漏掉。
//     所有元素都显示后定时器自动停掉，不长期占用。
export function useReveal(rootRef) {
  let io = null
  let timer = 0

  function root() {
    return (rootRef && rootRef.value) || document
  }

  function show(el) {
    if (el.classList.contains('in')) return
    el.classList.add('in')
    if (io) io.unobserve(el)
  }

  function sweep() {
    root()
      .querySelectorAll('[data-reveal]:not(.in)')
      .forEach((el) => {
        const r = el.getBoundingClientRect()
        if (r.top < window.innerHeight && r.bottom > 0) show(el)
      })
  }

  onMounted(() => {
    const targets = Array.from(root().querySelectorAll('[data-reveal]'))
    if (!('IntersectionObserver' in window)) {
      targets.forEach(show)
      return
    }
    io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) show(entry.target)
        })
      },
      { threshold: 0.01, rootMargin: '0px' }
    )
    targets.forEach((el) => io.observe(el))

    window.addEventListener('scroll', sweep, { passive: true })
    sweep()

    timer = setInterval(() => {
      if (!root().querySelector('[data-reveal]:not(.in)')) {
        clearInterval(timer)
        timer = 0
        return
      }
      sweep()
    }, 250)
  })

  onBeforeUnmount(() => {
    window.removeEventListener('scroll', sweep)
    clearInterval(timer)
    if (io) io.disconnect()
  })
}
