import { useEffect, useState } from 'react'
import { isGuide } from '../models'
import { useBag, useBuildStore, useFlower } from '../state/buildStore'
import { say } from '../state/guide'
import { rulesFor } from '../story/rules'
import { PipFace } from './PipFace'

const SHOW_FOR = 4200

/** Something Pip has to say about it, the button that settles a tapped place, or a first nudge. */
export function Notice() {
  const flower = useFlower()
  const notice = useBuildStore((state) => state.notice)
  const trying = useBuildStore((state) => state.trying)
  const untouched = useBuildStore((state) => state.placed.length === 0 && state.held === null)
  const { open } = useBag()
  const [expired, setExpired] = useState(0)
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setExpired(notice.key), SHOW_FOR)
    return () => clearTimeout(timer)
  }, [notice])
  const showing = notice && notice.key > expired
  const { guided, loose } = rulesFor(flower)
  // Until the guide has been built there is nobody to speak.
  const speaks = !isGuide(flower.id)
  return (
    <div className="notice-area" role="status">
      {trying ? (
        <button
          type="button"
          className="button primary settle"
          onClick={() => useBuildStore.getState().place(trying, 0.7, true)}
        >
          Click it on
        </button>
      ) : showing ? (
        <p key={notice.key} className="toast">
          {speaks && <PipFace />}
          {say(notice.text)}
        </p>
      ) : (
        untouched &&
        open && (
          <p className="hint">
            {guided
              ? 'Find a block for step 1 and drag it up here'
              : loose
                ? 'Find something flat to start with'
                : 'Drag the first block up here'}
          </p>
        )
      )}
    </div>
  )
}
