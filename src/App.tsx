import { PARTS_FRAMING, PartsDisplay } from './scene/PartsDisplay'
import { Stage } from './scene/Stage'
import { Hud } from './ui/Hud'

export function App() {
  return (
    <>
      <Stage framing={PARTS_FRAMING}>
        <PartsDisplay />
      </Stage>
      <Hud />
    </>
  )
}
