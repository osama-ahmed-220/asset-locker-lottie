import { Button } from '@asset-locker/ui'
import { useTheme } from '~/lib/theme'

export function ThemeToggle() {
  const { theme, toggle } = useTheme()
  return (
    <Button variant="ghost" size="sm" onClick={toggle} aria-label="toggle theme">
      {theme === 'light' ? '☾' : '☀'}
    </Button>
  )
}
