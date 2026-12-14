import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { PageHeader } from '@/components/app-shell'
import { useLogout, useMe, useUpdateMe } from '@/hooks/use-auth'
import { ApiError } from '@/lib/api'

export function SettingsPage() {
  const { data: me } = useMe()
  const logout = useLogout()
  if (!me) return null
  return (
    <>
      <PageHeader title="Me" description={`Logged in as ${me.username}${me.isAdmin ? ', with admin access' : ''}.`} />
      <div className="space-y-10">
        <NameForm initial={me.displayName} />
        <PasswordForm />
        <section>
          <Button variant="outline" size="touch" onClick={() => logout.mutate()}>Log out</Button>
        </section>
      </div>
    </>
  )
}

function NameForm({ initial }: { initial: string }) {
  const [name, setName] = useState(initial)
  const update = useUpdateMe()
  const submit = (e: FormEvent) => {
    e.preventDefault()
    update.mutate({ displayName: name.trim() }, { onSuccess: () => toast.success('Name saved') })
  }
  return (
    <form onSubmit={submit}>
      <h2 className="mb-3 text-lg font-semibold">Your name</h2>
      <FieldGroup className="gap-4">
        <Field>
          <FieldLabel htmlFor="display-name">Name shown in the app</FieldLabel>
          <Input id="display-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
        </Field>
        <Button type="submit" size="touch" variant="secondary" className="w-fit" disabled={!name.trim() || name.trim() === initial || update.isPending}>
          Save name
        </Button>
      </FieldGroup>
    </form>
  )
}

function PasswordForm() {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const update = useUpdateMe()
  const tooShort = next.length > 0 && next.length < 6
  const submit = (e: FormEvent) => {
    e.preventDefault()
    update.mutate(
      { currentPassword: current, newPassword: next },
      {
        onSuccess: () => {
          toast.success('Password changed')
          setCurrent('')
          setNext('')
        },
      },
    )
  }
  const err = update.error instanceof ApiError ? update.error.message : update.error ? 'Couldn’t change the password. Try again.' : null
  return (
    <form onSubmit={submit}>
      <h2 className="mb-3 text-lg font-semibold">Password</h2>
      <FieldGroup className="gap-4">
        <Field>
          <FieldLabel htmlFor="current-password">Current password</FieldLabel>
          <Input id="current-password" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
        </Field>
        <Field data-invalid={tooShort || undefined}>
          <FieldLabel htmlFor="new-password">New password</FieldLabel>
          <Input id="new-password" type="password" autoComplete="new-password" value={next} aria-invalid={tooShort || undefined} onChange={(e) => setNext(e.target.value)} />
          <FieldError>{tooShort ? 'Use at least 6 characters.' : undefined}</FieldError>
        </Field>
        {err && <p role="alert" className="text-[0.95rem] text-destructive">{err}</p>}
        <Button type="submit" size="touch" variant="secondary" className="w-fit" disabled={!current || next.length < 6 || update.isPending}>
          Change password
        </Button>
      </FieldGroup>
    </form>
  )
}
