import { useEffect, useState } from 'react'
import { pipPhoto } from '../scene/photos'
import { inTurn } from './inTurn'

/** Pip, looking out of a button or beside something being said. */
export function PipFace() {
  const [src, setSrc] = useState<string>()
  useEffect(() => inTurn(() => setSrc(pipPhoto())), [])
  return <span className="pip-face">{src && <img src={src} alt="" />}</span>
}
