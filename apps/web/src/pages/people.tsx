import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router'
import { ChevronRight, EllipsisVertical, UserPlus } from 'lucide-react'
import { toast } from 'sonner'
import type { UserDto } from '@bookshelf/shared'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from '@/components/ui/drawer'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { PageHeader } from '@/components/app-shell'
import { BackLink } from '@/components/back-link'
import { Shelf } from '@/components/shelf'
import { ErrorState, ListSkeleton } from '@/components/states'
import { useMe } from '@/hooks/use-auth'
import { useAdminUpdateUser, useCreateUser, useUser, useUsers } from '@/hooks/use-users'
import { possessive } from '@/lib/format'

export function PeoplePage() {
  const { data: me } = useMe()
  const { data: users, isPending, error } = useUsers()
  const update = useAdminUpdateUser()
  const [adding, setAdding] = useState(false)
  const [resetting, setResetting] = useState<UserDto | null>(null)

  const setAdmin = (u: UserDto, isAdmin: boolean) =>
    update.mutate(
      { id: u.id, isAdmin },
      {
        onSuccess: () => toast.success(isAdmin ? `${u.displayName} is now an admin` : `${u.displayName} is no longer an admin`),
        onError: (err) => toast.error(err.message),
      },
    )

  return (
    <>
      <PageHeader
        title="People"
        description="Open someone’s shelf to see or fix their books."
        action={
          <Button size="icon-touch" aria-label="Add a person" onClick={() => setAdding(true)}>
            <UserPlus aria-hidden />
          </Button>
        }
      />
      {error ? <ErrorState error={error} /> : isPending ? <ListSkeleton /> : (
        <ul className="divide-y">
          {users.map((u) => (
            <li key={u.id} className="flex items-center gap-2">
              <Link to={u.id === me?.id ? '/' : `/people/${u.id}`} className="-ml-3 flex min-h-16 flex-1 items-center gap-3 rounded-xl px-3 hover:bg-accent/60">
                <span aria-hidden className="flex size-10 items-center justify-center rounded-full bg-cloth-soft text-lg font-semibold text-cloth">
                  {u.displayName.slice(0, 1).toUpperCase()}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{u.displayName}{u.id === me?.id && ' (you)'}</span>
                  <span className="block text-sm text-muted-foreground">
                    {u.username}{u.isAdmin && ', admin'}
                  </span>
                </span>
                <ChevronRight aria-hidden className="size-5 text-muted-foreground" />
              </Link>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon-touch" aria-label={`Options for ${u.displayName}`}>
                    <EllipsisVertical aria-hidden />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem className="min-h-11" onSelect={() => setResetting(u)}>Reset password</DropdownMenuItem>
                  <DropdownMenuItem className="min-h-11" onSelect={() => setAdmin(u, !u.isAdmin)}>
                    {u.isAdmin ? 'Remove admin access' : 'Make admin'}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </li>
          ))}
        </ul>
      )}
      <AddPersonDrawer open={adding} onClose={() => setAdding(false)} />
      <ResetPasswordDialog user={resetting} onClose={() => setResetting(null)} />
    </>
  )
}

function AddPersonDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const create = useCreateUser()
  const [displayName, setDisplayName] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [isAdmin, setIsAdmin] = useState(false)
  const usernameOk = /^[a-z0-9_.-]{3,32}$/.test(username.trim().toLowerCase())

  const reset = () => { setDisplayName(''); setUsername(''); setPassword(''); setIsAdmin(false); create.reset() }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    create.mutate(
      { displayName: displayName.trim(), username: username.trim().toLowerCase(), password, isAdmin },
      {
        onSuccess: (u) => {
          toast.success(`Added ${u.displayName}`, { description: `They can log in as ${u.username}.` })
          reset()
          onClose()
        },
      },
    )
  }

  return (
    <Drawer open={open} onOpenChange={(o) => { if (!o) { reset(); onClose() } }}>
      <DrawerContent className="mx-auto max-w-lg">
        <form onSubmit={submit}>
          <DrawerHeader className="text-left">
            <DrawerTitle className="text-xl">Add a person</DrawerTitle>
            <DrawerDescription>They get their own shelf and log in with this username and password.</DrawerDescription>
          </DrawerHeader>
          <FieldGroup className="max-h-[60dvh] gap-5 overflow-y-auto px-4">
            <Field>
              <FieldLabel htmlFor="new-name">Name</FieldLabel>
              <Input id="new-name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
            </Field>
            <Field data-invalid={(username.length > 0 && !usernameOk) || undefined}>
              <FieldLabel htmlFor="new-username">Username</FieldLabel>
              <Input id="new-username" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={username}
                aria-invalid={(username.length > 0 && !usernameOk) || undefined}
                onChange={(e) => setUsername(e.target.value)} />
              <FieldDescription>3 to 32 letters or numbers. Dots, dashes and underscores are fine.</FieldDescription>
            </Field>
            <Field data-invalid={(password.length > 0 && password.length < 6) || undefined}>
              <FieldLabel htmlFor="new-password">Password</FieldLabel>
              <Input id="new-password" type="text" autoComplete="off" value={password} onChange={(e) => setPassword(e.target.value)} />
              <FieldError>{password.length > 0 && password.length < 6 ? 'Use at least 6 characters.' : undefined}</FieldError>
            </Field>
            <Field orientation="horizontal">
              <Switch id="new-admin" checked={isAdmin} onCheckedChange={setIsAdmin} />
              <FieldLabel htmlFor="new-admin" className="font-normal">Admin: can see and edit everyone’s books and add people</FieldLabel>
            </Field>
            {create.error && <p role="alert" className="text-[0.95rem] text-destructive">{create.error.message}</p>}
          </FieldGroup>
          <DrawerFooter className="pb-[max(1rem,env(safe-area-inset-bottom))]">
            <Button type="submit" size="touch" disabled={!displayName.trim() || !usernameOk || password.length < 6 || create.isPending}>
              Add person
            </Button>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </Drawer>
  )
}

function ResetPasswordDialog({ user, onClose }: { user: UserDto | null; onClose: () => void }) {
  const update = useAdminUpdateUser()
  const [password, setPassword] = useState('')
  const close = () => { setPassword(''); update.reset(); onClose() }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!user) return
    update.mutate({ id: user.id, password }, {
      onSuccess: () => { toast.success(`Password reset for ${user.displayName}`); close() },
    })
  }
  return (
    <Dialog open={!!user} onOpenChange={(o) => !o && close()}>
      <DialogContent>
        <form onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>Reset password for {user?.displayName}</DialogTitle>
            <DialogDescription>Tell them the new password. They can change it later under Me.</DialogDescription>
          </DialogHeader>
          <Field className="my-5">
            <FieldLabel htmlFor="reset-password">New password</FieldLabel>
            <Input id="reset-password" type="text" autoComplete="off" value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          {update.error && <p role="alert" className="mb-3 text-[0.95rem] text-destructive">{update.error.message}</p>}
          <DialogFooter>
            <Button type="submit" size="touch" disabled={password.length < 6 || update.isPending}>Reset password</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function PersonShelfPage() {
  const id = Number(useParams().id)
  const { data: me } = useMe()
  const { data: user, isPending, error } = useUser(id)
  if (error) return <><BackLink fallback="/people" /><ErrorState error={error} /></>
  if (isPending || !me) return <ListSkeleton />
  return (
    <>
      <PageHeader back={<BackLink fallback="/people" label="People" />} title={`${possessive(user.displayName)} books`} />
      <Shelf user={user} isMe={user.id === me.id} />
    </>
  )
}
