import { Button, Card, Input } from '@asset-locker/ui'
import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { toast } from 'sonner'
import { signIn, signUp } from '~/lib/auth-client'

export const Route = createFileRoute('/login')({
  component: LoginPage,
})

function LoginPage() {
  const router = useRouter()
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [email, setEmail] = useState('demo@asset-locker.local')
  const [password, setPassword] = useState('demo-password-12345')
  const [name, setName] = useState('Demo')
  const [busy, setBusy] = useState(false)

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      const { error } =
        mode === 'signin'
          ? await signIn.email({ email, password })
          : await signUp.email({ email, password, name })
      if (error) throw new Error(error.message)
      toast.success(mode === 'signin' ? 'signed in' : 'account created')
      await router.navigate({ to: '/library' })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-4">
      <Card className="p-6">
        <h1 className="mb-1 text-xl font-semibold">Asset Locker</h1>
        <p className="mb-6 text-sm text-muted">
          {mode === 'signin' ? 'Sign in to continue' : 'Create an account'}
        </p>
        <form onSubmit={onSubmit} className="space-y-3">
          {mode === 'signup' && (
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" />
          )}
          <Input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="email@example.com"
          />
          <Input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="password"
          />
          <Button type="submit" disabled={busy} className="w-full">
            {busy ? 'Working…' : mode === 'signin' ? 'Sign in' : 'Create account'}
          </Button>
        </form>
        <button
          type="button"
          onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')}
          className="mt-4 w-full text-sm text-muted hover:text-fg"
        >
          {mode === 'signin' ? 'Need an account? Sign up' : 'Have an account? Sign in'}
        </button>
      </Card>
    </main>
  )
}
