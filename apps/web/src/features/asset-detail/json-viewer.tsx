import { useMemo, useState } from 'react'

export function JsonViewer({ value }: { value: unknown }) {
  const [collapsed, setCollapsed] = useState(true)
  const text = useMemo(() => JSON.stringify(value, null, 2), [value])
  const truncated = collapsed && text.length > 2000

  return (
    <div className="rounded-lg border border-border">
      <div className="flex items-center justify-between border-b border-border px-3 py-2 text-xs text-muted">
        <span>raw JSON</span>
        <button type="button" onClick={() => setCollapsed((c) => !c)} className="hover:text-fg">
          {collapsed ? 'expand' : 'collapse'}
        </button>
      </div>
      <pre className="max-h-[60vh] overflow-auto p-3 text-xs leading-relaxed">
        {truncated ? `${text.slice(0, 2000)}\n… ${text.length - 2000} more chars` : text}
      </pre>
    </div>
  )
}
