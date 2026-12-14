import { useLayoutEffect, type RefObject } from 'react'

export function useReveal(scope: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    if (!scope.current || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue
        observer.unobserve(target)
        target.animate([{ opacity: 0, transform: 'translateY(48px)' }, { opacity: 1, transform: 'none' }],
          { duration: 1100, easing: 'cubic-bezier(.16,1,.3,1)' })
      }
    }, { rootMargin: '0px 0px -8% 0px' })
    scope.current.querySelectorAll('[data-reveal]').forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [scope])
}
