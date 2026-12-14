import { cn } from '@/lib/utils'
import { formatDate } from '@/lib/format'

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']

/** Library-style rubber stamp for a reading date. The one bold element in the design. */
export function DateStamp({
  date,
  kind,
  land = false,
  className,
}: {
  date: string
  kind: 'started' | 'finished'
  /** Play the stamp-landing animation (used right after marking a book finished). */
  land?: boolean
  className?: string
}) {
  const [y, m, d] = date.split('-').map(Number)
  // Tilt varies a little per date so a list of stamps looks hand-stamped, not printed.
  const tilt = ((d * 7 + m * 3) % 7) - 4
  return (
    <span
      role="img"
      aria-label={`${kind === 'finished' ? 'Finished' : 'Started'} ${formatDate(date)}`}
      style={{ ['--stamp-tilt' as string]: `${tilt}deg`, transform: `rotate(${tilt}deg)` }}
      className={cn(
        'inline-flex select-none items-center rounded-[3px] border-2 px-1.5 py-px font-stamp text-[0.8rem] leading-5 tracking-wide',
        'shadow-[inset_0_0_0_1.5px_var(--background),inset_0_0_0_2.5px_currentColor]',
        kind === 'finished' ? 'border-stamp text-stamp' : 'border-cloth/70 text-cloth/80',
        land && 'stamp-land',
        className,
      )}
    >
      {String(d).padStart(2, '0')} {MONTHS[m - 1]} {y}
    </span>
  )
}
