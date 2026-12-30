import { useLayoutEffect, useRef } from 'react'
import { useViewStore, type Insets } from '../state/viewStore'

/** Matches the breakpoint in globals.css where the book sits open beside the build. */
const WIDE = window.matchMedia('(min-width: 900px)')

/** Reports how much of a screen edge an element covers, so the camera can work around it. */
export function useInset<T extends HTMLElement>(side: keyof Insets) {
  const element = useRef<T>(null)
  useLayoutEffect(() => {
    const node = element.current!
    const measure = () => {
      const { top, bottom, right } = node.getBoundingClientRect()
      const covered = {
        top: bottom,
        bottom: window.innerHeight - top,
        // On a narrow screen the book covers the build instead of sitting beside it.
        left: WIDE.matches ? right : 0,
      }
      useViewStore.getState().setInset(side, Math.round(covered[side]))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    window.addEventListener('resize', measure)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [side])
  return element
}
