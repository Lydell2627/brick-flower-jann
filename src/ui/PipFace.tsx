import { useEffect, useState } from 'react'
import { facePhoto } from '../scene/photos'
import { useGuide } from '../state/guide'
import { inTurn } from './inTurn'

/** The guide, looking out of a button or beside something being said. */
export function PipFace() {
  const guide = useGuide()
  const [src, setSrc] = useState<string>()
  useEffect(() => inTurn(() => setSrc(facePhoto(guide))), [guide])
  return <span className="pip-face">{src && <img src={src} alt="" />}</span>
}
