import { reducedMotion } from '../motion'
import { HEART } from './Hearts'

const COUNT = 9

/** Sends a few hearts up from a point on the screen. They clear themselves away. */
export function burst(x: number, y: number) {
  if (reducedMotion.matches) return
  for (let i = 0; i < COUNT; i++) {
    const heart = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    heart.setAttribute('viewBox', '0 0 20 20')
    heart.setAttribute('class', 'burst-heart')
    heart.setAttribute('aria-hidden', 'true')
    heart.style.left = `${x}px`
    heart.style.top = `${y}px`
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    path.setAttribute('d', HEART)
    heart.append(path)
    document.body.append(heart)
    const across = (i / (COUNT - 1) - 0.5) * 150 + (Math.random() - 0.5) * 30
    const size = 0.6 + Math.random() * 0.8
    const lean = (Math.random() - 0.5) * 60
    void heart
      .animate(
        [
          { transform: 'translate(-50%, -50%) scale(0)', opacity: 1 },
          { transform: `translate(calc(-50% + ${across * 0.6}px), calc(-50% - 60px)) scale(${size}) rotate(${lean}deg)`, opacity: 1, offset: 0.35 },
          { transform: `translate(calc(-50% + ${across}px), calc(-50% - ${130 + Math.random() * 70}px)) scale(${size * 0.8}) rotate(${-lean}deg)`, opacity: 0 },
        ],
        { duration: 1100 + Math.random() * 500, easing: 'cubic-bezier(0.2, 0.7, 0.4, 1)' },
      )
      .finished.finally(() => heart.remove())
  }
}
