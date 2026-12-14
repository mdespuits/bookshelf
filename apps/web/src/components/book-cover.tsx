import { useState } from 'react'
import type { BookDto } from '@bookshelf/shared'
import { cn } from '@/lib/utils'

// Bookcloth colours for books without a cover image. Picked per title so each book keeps its colour.
const CLOTHS = [
  { bg: '#1d5c53', fg: '#e8f1ee' },
  { bg: '#5b3a9e', fg: '#efe9f8' },
  { bg: '#9a3d2f', fg: '#f8ebe7' },
  { bg: '#2f4f86', fg: '#e8eef8' },
  { bg: '#c58a12', fg: '#fff6e0' },
  { bg: '#3e6b2f', fg: '#ecf4e6' },
  { bg: '#7a2e5c', fg: '#f7e8f1' },
]

function hash(s: string) {
  let h = 0
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0
  return Math.abs(h)
}

const SIZES = {
  sm: 'w-12 h-[4.5rem] rounded-[3px] text-[0.5rem]',
  md: 'w-16 h-24 rounded-[4px] text-[0.6rem]',
  lg: 'w-32 h-48 rounded-md text-sm',
}

export function BookCover({ book, size = 'md', className }: {
  book: Pick<BookDto, 'title' | 'coverUrl'>
  size?: keyof typeof SIZES
  className?: string
}) {
  const [broken, setBroken] = useState(false)
  const base = cn('relative shrink-0 overflow-hidden shadow-[2px_2px_0_rgba(30,41,51,0.12)]', SIZES[size], className)

  if (book.coverUrl && !broken) {
    return (
      <img
        src={book.coverUrl}
        alt=""
        loading="lazy"
        onError={() => setBroken(true)}
        className={cn(base, 'bg-muted object-cover')}
      />
    )
  }
  const cloth = CLOTHS[hash(book.title) % CLOTHS.length]
  return (
    <div aria-hidden className={base} style={{ background: cloth.bg, color: cloth.fg }}>
      {/* spine hinge */}
      <div className="absolute inset-y-0 left-[9%] w-px bg-current opacity-30" />
      {/* Tiny covers are just colour; the title sits right next to them anyway. */}
      {size !== 'sm' && (
        <div className="absolute inset-0 flex items-start pt-[18%] pr-[8%] pl-[18%]">
          <span lang="en" className="line-clamp-4 leading-tight font-semibold hyphens-auto">{book.title}</span>
        </div>
      )}
    </div>
  )
}
