import { READING_STATUSES, type ReadingStatus } from '@bookshelf/shared'
import { STATUS_WORDS } from '@/lib/format'
import { cn } from '@/lib/utils'

const TONE: Record<ReadingStatus, string> = {
  reading: 'aria-checked:border-marigold aria-checked:bg-marigold-soft',
  want: 'aria-checked:border-cloth aria-checked:bg-cloth-soft',
  finished: 'aria-checked:border-stamp aria-checked:bg-stamp-soft',
  dnf: 'aria-checked:border-foreground/40 aria-checked:bg-muted',
}

export function StatusPicker({ value, onChange }: { value: ReadingStatus; onChange: (s: ReadingStatus) => void }) {
  return (
    <div role="radiogroup" aria-label="Status" className="grid grid-cols-2 gap-2">
      {READING_STATUSES.map((s) => (
        <button
          key={s}
          type="button"
          role="radio"
          aria-checked={value === s}
          onClick={() => onChange(s)}
          className={cn(
            'h-12 rounded-lg border-2 border-transparent bg-secondary px-3 text-left text-[0.95rem] font-medium transition-colors',
            TONE[s],
          )}
        >
          {STATUS_WORDS[s]}
        </button>
      ))}
    </div>
  )
}
