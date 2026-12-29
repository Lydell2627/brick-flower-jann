import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { Vector3 } from 'three'

export interface Label {
  text: string
  position: readonly [x: number, y: number, z: number]
}

const projected = new Vector3()

/** Screen-space captions that follow points in the scene. */
export function Labels({ labels }: { labels: readonly Label[] }) {
  const container = useThree((state) => state.gl.domElement.parentElement)
  const invalidate = useThree((state) => state.invalidate)
  const elements = useRef<HTMLSpanElement[]>([])

  useEffect(() => {
    elements.current = labels.map(({ text }) => {
      const element = document.createElement('span')
      element.className = 'part-label'
      element.textContent = text
      container?.append(element)
      return element
    })
    invalidate()
    return () => elements.current.forEach((element) => element.remove())
  }, [container, invalidate, labels])

  useFrame(({ camera, size }) => {
    elements.current.forEach((element, i) => {
      projected.set(...labels[i]!.position).project(camera)
      const x = ((projected.x + 1) / 2) * size.width
      const y = ((1 - projected.y) / 2) * size.height
      element.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`
      element.hidden = projected.z > 1
    })
  })
  return null
}
