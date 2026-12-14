import { ChevronLeft } from 'lucide-react'
import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'

/** Goes back in history when there is some, otherwise to a sensible parent page. */
export function BackLink({ fallback = '/', label = 'Back' }: { fallback?: string; label?: string }) {
  const navigate = useNavigate()
  return (
    <Button
      variant="ghost"
      size="touch"
      data-icon="inline-start"
      className="text-muted-foreground"
      onClick={() => (window.history.state?.idx > 0 ? navigate(-1) : navigate(fallback))}
    >
      <ChevronLeft aria-hidden />
      {label}
    </Button>
  )
}
