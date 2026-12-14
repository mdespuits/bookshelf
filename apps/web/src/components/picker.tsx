import { useState } from 'react'
import { Check, Plus } from 'lucide-react'
import {
  Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList,
} from '@/components/ui/command'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useDebounced } from '@/hooks/use-debounced'

export interface PickerOption { id: number; name: string; hint?: string }

/**
 * Searchable picker over an existing list (authors, series) that can also create a new entry
 * from whatever was typed. The server de-duplicates names, so "creating" a name that already
 * exists simply re-uses it.
 */
export function Picker({
  trigger,
  placeholder,
  useOptions,
  selectedIds = [],
  onPick,
  createLabel,
}: {
  trigger: React.ReactNode
  placeholder: string
  useOptions: (q: string) => { data?: PickerOption[]; isFetching: boolean }
  selectedIds?: number[]
  onPick: (option: { id?: number; name: string }) => void
  createLabel: (name: string) => string
}) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const debounced = useDebounced(q)
  const { data = [], isFetching } = useOptions(debounced)
  const typed = q.trim().replace(/\s+/g, ' ')
  const exact = data.some((o) => o.name.toLowerCase() === typed.toLowerCase())

  const pick = (o: { id?: number; name: string }) => {
    onPick(o)
    setQ('')
    setOpen(false)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent align="start" className="w-[min(22rem,calc(100vw-2.5rem))] p-0">
        <Command shouldFilter={false}>
          <CommandInput placeholder={placeholder} value={q} onValueChange={setQ} className="text-base" />
          <CommandList className="max-h-72">
            {!isFetching && !typed && data.length === 0 && <CommandEmpty>Start typing a name.</CommandEmpty>}
            {data.length > 0 && (
              <CommandGroup>
                {data.map((o) => (
                  <CommandItem key={o.id} value={`id-${o.id}`} onSelect={() => pick(o)} className="min-h-11 text-[0.95rem]">
                    <span className="flex-1">
                      {o.name}
                      {o.hint && <span className="block text-xs text-muted-foreground">{o.hint}</span>}
                    </span>
                    {selectedIds.includes(o.id) && <Check aria-label="Selected" className="text-cloth" />}
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
            {typed && !exact && (
              <CommandGroup>
                <CommandItem value="__create" onSelect={() => pick({ name: typed })} className="min-h-11 text-[0.95rem]">
                  <Plus aria-hidden />
                  {createLabel(typed)}
                </CommandItem>
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
