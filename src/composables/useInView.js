import { ref, onMounted, onBeforeUnmount } from 'vue'

// 用来控制 Canvas 动画「只在看得见的时候才跑」。
// 页面里有四个 Canvas，全开的话会白烧 CPU，也让手机发烫。
export function useInView(targetRef, threshold = 0.02) {
  const visible = ref(false)
  let io = null
  onMounted(() => {
    if (!('IntersectionObserver' in window)) {
      visible.value = true
      return
    }
    io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          visible.value = entry.isIntersecting
        })
      },
      { threshold }
    )
    if (targetRef.value) io.observe(targetRef.value)
  })
  onBeforeUnmount(() => io && io.disconnect())
  return visible
}
