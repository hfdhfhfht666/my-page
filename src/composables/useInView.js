import { ref, onMounted, onBeforeUnmount } from 'vue'

// 用来控制 Canvas 动画「只在看得见的时候才跑」。
// 页面里有近十个 Canvas（首屏流场、6 张卡片预览、当前演示），全开的话会白烧 CPU，也让手机发烫。
export function useInView(targetRef, threshold = 0.02) {
  // 初始值故意用 null 而不是 false：IntersectionObserver 的第一次回调才是真相。
  // 如果初始就是 false，屏幕外的元素回调时「值没变」，watch 不会触发，
  // onMounted 里已经启动的动画循环就永远没人去停 —— 实测 6 张卡片滚出屏幕后仍在逐帧重绘。
  const visible = ref(null)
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
