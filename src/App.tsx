import { FLOWERS } from './models'
import { modelBounds } from './models/bounds'
import { frameBounds } from './scene/framing'
import { Flower } from './scene/Flower'
import { Stage } from './scene/Stage'
import { Hud } from './ui/Hud'

const flower = FLOWERS[0]!
const framing = frameBounds(modelBounds(flower))

export function App() {
  return (
    <>
      <Stage framing={framing}>
        <Flower model={flower} />
      </Stage>
      <Hud title={flower.name} />
    </>
  )
}
