import { ref, onMounted, onBeforeUnmount } from 'vue'

// 用来控制 Canvas 动画「只在看得见的时候才跑」。
// 页面里有近十个 Canvas（首屏流场、6 张卡片预览、当前演示），全开的话会白烧 CPU，也让手机发烫。
//
// optimistic：挂载后是否先乐观地跑起来。
// 点卡片时会平滑滚动到演示区，组件挂载那一刻它还在屏幕外，
// IntersectionObserver 必然先报一次 false。照单全收的话，
// onMounted 里刚启动的循环会被掐断，画布就空着等滚动结束 ——
// 实测这个空白有几百毫秒，肉眼就是「点完卡片演示区白了一下」。
// 所以演示区用 optimistic: true：「从没进过视口」的 false 判定直接忽略，
// 只有「进过视口、后来又滚出去」才算真的离开。
// 卡片预览不用乐观启动，它们本来就该等进了视口再跑。
export function useInView(targetRef, threshold = 0.02, optimistic = false) {
  // 初始值故意用 null 而不是 false：IntersectionObserver 的第一次回调才是真相。
  // 如果初始就是 false，屏幕外的元素回调时「值没变」，watch 不会触发，
  // onMounted 里已经启动的动画循环就永远没人去停 —— 实测 6 张卡片滚出屏幕后仍在逐帧重绘。
  const visible = ref(optimistic ? true : null)
  let io = null
  let seen = false
  onMounted(() => {
    if (!('IntersectionObserver' in window)) {
      visible.value = true
      return
    }
    io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            seen = true
            visible.value = true
          } else if (seen || !optimistic) {
            visible.value = false
          }
        })
      },
      { threshold }
    )
    if (targetRef.value) io.observe(targetRef.value)
  })
  onBeforeUnmount(() => io && io.disconnect())
  return visible
}
