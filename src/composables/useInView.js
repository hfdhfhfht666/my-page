import { ref, onMounted, onBeforeUnmount } from 'vue'

// 用来控制 Canvas 动画「只在看得见的时候才跑」。
// 页面里有近十个 Canvas（首屏流场、6 张卡片预览、当前演示），全开的话会白烧 CPU，也让手机发烫。
//
// settle：判定「离开视口」后要等多少毫秒才真的停。
// 滚动过程中 IntersectionObserver 会先报一次 false（目标还在屏幕外），紧接着又报 true（滚进来了）。
// 如果 false 一到就停，画布会在滚动途中被掐断，肉眼看到的就是「点完卡片，演示区空白一秒」。
// 演示区用 400ms 度过这段滚动期；卡片预览不需要，保持 0。
export function useInView(targetRef, threshold = 0.02, settle = 0) {
  // 初始值故意用 null 而不是 false：IntersectionObserver 的第一次回调才是真相。
  // 如果初始就是 false，屏幕外的元素回调时「值没变」，watch 不会触发，
  // onMounted 里已经启动的动画循环就永远没人去停 —— 实测 6 张卡片滚出屏幕后仍在逐帧重绘。
  const visible = ref(null)
  let io = null
  let timer = 0
  onMounted(() => {
    if (!('IntersectionObserver' in window)) {
      visible.value = true
      return
    }
    io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const v = entry.isIntersecting
          clearTimeout(timer)
          if (v || !settle) {
            visible.value = v
          } else {
            timer = setTimeout(() => {
              visible.value = false
            }, settle)
          }
        })
      },
      { threshold }
    )
    if (targetRef.value) io.observe(targetRef.value)
  })
  onBeforeUnmount(() => {
    clearTimeout(timer)
    if (io) io.disconnect()
  })
  return visible
}
