import { listed, useTogetherStore } from '../state/together'
import { HEART } from './Hearts'

/** Who else is in the garden right now, and roughly what they are up to. */
export function Company({ with: here = 'garden' }: { with?: string }) {
  const company = useTogetherStore((state) => state.here)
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
