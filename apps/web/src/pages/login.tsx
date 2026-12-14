import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Wordmark } from '@/components/app-shell'
import { DateStamp } from '@/components/date-stamp'
import { useLogin } from '@/hooks/use-auth'
import { todayIso } from '@bookshelf/shared'

export function LoginPage() {
  const login = useLogin()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    login.mutate({ username, password }, { onSuccess: () => navigate('/', { replace: true }) })
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-6 py-12">
      <Wordmark />
      <h1 className="mt-10 text-[2rem] leading-tight font-bold tracking-tight">What are you reading?</h1>
      <div className="mt-3 mb-8">
        <DateStamp date={todayIso()} kind="finished" />
      </div>

      <form onSubmit={submit} noValidate>
        <FieldGroup className="gap-5">
          <Field>
            <FieldLabel htmlFor="username">Username</FieldLabel>
            <Input
              id="username"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="password">Password</FieldLabel>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </Field>
          {login.error && (
            <p role="alert" className="text-[0.95rem] text-destructive">
              {login.error.message}
            </p>
          )}
          <Button type="submit" size="touch" disabled={login.isPending || !username || !password}>
            {login.isPending ? 'Logging in…' : 'Log in'}
          </Button>
        </FieldGroup>
      </form>
      <p className="mt-6 text-sm text-muted-foreground">Forgot your password? Ask a grown-up with an admin account to reset it.</p>
    </main>
  )
}
