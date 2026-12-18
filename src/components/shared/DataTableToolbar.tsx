import { Search } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Input } from '@/components/ui/input'
import { useDebounce } from '@/hooks/useDebounce'
import { useT } from '@/hooks/useT'

export function DataTableToolbar({ onSearchChange, placeholder, defaultValue = '', children }: { onSearchChange: (v: string) => void; placeholder?: string; defaultValue?: string; children?: ReactNode }) {
  const { t } = useT()
  const [value, setValue] = useState(defaultValue)
  const debounced = useDebounce(value, 300)
  const cb = useRef(onSearchChange)
  cb.current = onSearchChange
  useEffect(() => { cb.current(debounced) }, [debounced])
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      <div className="relative w-full sm:w-72">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input value={value} onChange={(e) => setValue(e.target.value)} placeholder={placeholder ?? t('common.searchPlaceholder')} aria-label={t('common.search')} className="pl-8" />
      </div>
      {children}
    </div>
  )
}
