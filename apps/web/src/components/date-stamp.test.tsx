import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { DateStamp } from './date-stamp'

describe('DateStamp', () => {
  it('shows a library-style date and a readable label', () => {
    render(<DateStamp date="2026-12-04" kind="finished" />)
    const stamp = screen.getByRole('img', { name: 'Finished 4 Dec 2026' })
    expect(stamp).toHaveTextContent('04 DEC 2026')
  })
})
