import { onMounted, onBeforeUnmount } from 'vue'

// 滚动入场：元素进入视口后加 .in 类。
// 注意：入场动画只做 opacity / transform，这两样由合成器处理，不触发重排。
export function useReveal(rootRef) {
  let io = null
  onMounted(() => {
    const root = (rootRef && rootRef.value) || document
    const targets = Array.from(root.querySelectorAll('[data-reveal]'))
    if (!('IntersectionObserver' in window)) {
      targets.forEach((el) => el.classList.add('in'))
      return
    }
    io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in')
            io.unobserve(entry.target)
          }
        })
      },
      { threshold: 0.1, rootMargin: '0px 0px -48px 0px' }
    )
    targets.forEach((el) => io.observe(el))
  })
  onBeforeUnmount(() => io && io.disconnect())
}
