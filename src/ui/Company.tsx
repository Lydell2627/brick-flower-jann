import { listed, useTogetherStore } from '../state/together'
import { JUMP } from '../story/jump'
import { HEART } from './Hearts'

/** Something to know about where this is being kept. */
const Aside = ({ children }: { children: string }) => (
  <span className="company" data-aside role="status">
    <span>{children}</span>
  </span>
)

/** Who else is in the garden right now, and roughly what they are up to. */
export function Company({ with: here = 'garden' }: { with?: string }) {
  const company = useTogetherStore((state) => state.here)
  const cut = useTogetherStore((state) => state.cut)
  if (JUMP > 0) return <Aside>Only looking: nothing here is kept</Aside>
  if (cut) return <Aside>No connection: kept on this device for now</Aside>
  if (company.length === 0) return null
  const beside = company.filter(({ doing }) => doing === here)
  const names = listed((beside.length > 0 ? beside : company).map(({ name }) => name))
  const many = (beside.length || company.length) > 1 ? 'are' : 'is'
  const elsewhere = company[0]!.doing.startsWith('build:') ? 'building' : company[0]!.doing.startsWith('puzzle:') ? 'puzzling' : 'in the garden'
  return (
    <span className="company" role="status">
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <path d={HEART} />
      </svg>
      <span>
        {names} {many} {beside.length === 0 ? elsewhere : here === 'garden' ? 'here' : 'here with you'}
      </span>
    </span>
  )
}
