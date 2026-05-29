import { Input } from '@asset-locker/ui'

interface Props {
  value: string
  onChange: (next: string) => void
}

export function SearchBar({ value, onChange }: Props) {
  return (
    <Input
      type="search"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder="Search by name…"
      className="max-w-sm"
    />
  )
}
