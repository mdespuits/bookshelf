import { Star } from 'lucide-react'
import { cn } from '@/lib/utils'

export function StarRating({ value, onChange }: { value: number | null; onChange?: (v: number | null) => void }) {
  if (!onChange) {
    if (!value) return null
    return (
      <span role="img" aria-label={`${value} out of 5 stars`} className="inline-flex gap-0.5 text-marigold">
        {Array.from({ length: 5 }, (_, i) => (
          <Star key={i} aria-hidden className={cn('size-3.5', i < value ? 'fill-current' : 'text-input')} />
        ))}
      </span>
    )
  }
  return (
    <div role="radiogroup" aria-label="Rating" className="flex">
      {Array.from({ length: 5 }, (_, i) => {
        const n = i + 1
        const on = !!value && n <= value
        return (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} star${n > 1 ? 's' : ''}`}
            // Tapping the current rating again clears it.
            onClick={() => onChange(value === n ? null : n)}
            className="flex size-11 items-center justify-center rounded-lg"
          >
            <Star aria-hidden className={cn('size-7 transition-colors', on ? 'fill-marigold text-marigold' : 'text-input')} />
          </button>
        )
      })}
    </div>
  )
}
