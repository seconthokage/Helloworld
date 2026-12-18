import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

export interface Option { value: string; label: string }

export function FilterSelect({ value, onChange, options, label, className }: { value: string; onChange: (v: string) => void; options: Option[]; label: string; className?: string }) {
  return (
    <Select value={value} onValueChange={(v) => onChange(String(v ?? ''))} items={options}>
      <SelectTrigger aria-label={label} className={className ?? 'w-full sm:w-44'}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
