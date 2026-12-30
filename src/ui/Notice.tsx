import { useEffect, useState } from 'react'
import { useBag, useBuildStore } from '../state/buildStore'

const SHOW_FOR = 3500

export function Notice() {
  const notice = useBuildStore((state) => state.notice)
  const untouched = useBuildStore((state) => state.placed.length === 0 && state.held === null)
  const { open } = useBag()
  const [expired, setExpired] = useState(0)
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setExpired(notice.key), SHOW_FOR)
    return () => clearTimeout(timer)
  }, [notice])
  const showing = notice && notice.key > expired
  return (
    <div className="notice-area" role="status">
      {showing ? (
        <p key={notice.key} className="toast">
          {notice.text}
        </p>
      ) : (
        untouched && open && <p className="hint">Find a block for step 1 and drag it up here</p>
      )}
    </div>
  )
}
