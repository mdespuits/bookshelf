import type { ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { Toaster } from '@/components/ui/sonner'
import { AppShell } from '@/components/app-shell'
import { EmptyState, ErrorState } from '@/components/states'
import { useMe } from '@/hooks/use-auth'
import { LoginPage } from '@/pages/login'
import { MyBooksPage } from '@/pages/my-books'
import { AddBookPage } from '@/pages/add-book'
import { NewBookPage } from '@/pages/book-new'
import { EditBookPage } from '@/pages/book-edit'
import { BookDetailPage } from '@/pages/book-detail'
import { SeriesPage } from '@/pages/series'
import { AuthorPage } from '@/pages/author'
import { SettingsPage } from '@/pages/settings'
import { PeoplePage, PersonShelfPage } from '@/pages/people'

export default function App() {
  return (
    <>
      <AuthGate>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<MyBooksPage />} />
            <Route path="add" element={<AddBookPage />} />
            <Route path="books/new" element={<NewBookPage />} />
            <Route path="books/:id" element={<BookDetailPage />} />
            <Route path="books/:id/edit" element={<EditBookPage />} />
            <Route path="series/:id" element={<SeriesPage />} />
            <Route path="authors/:id" element={<AuthorPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="people" element={<AdminOnly><PeoplePage /></AdminOnly>} />
            <Route path="people/:id" element={<AdminOnly><PersonShelfPage /></AdminOnly>} />
            <Route path="*" element={<EmptyState title="There’s no page here">Use the menu to get back to your books.</EmptyState>} />
          </Route>
        </Routes>
      </AuthGate>
      <Toaster theme="light" position="top-center" />
    </>
  )
}

function AuthGate({ children }: { children: ReactNode }) {
  const { data: me, isPending, error } = useMe()
  if (isPending) return <div aria-busy="true" className="min-h-dvh" />
  if (error) return <main className="mx-auto max-w-sm px-6 py-16"><ErrorState error={error} /></main>
  if (!me) return <LoginPage />
  return children
}

function AdminOnly({ children }: { children: ReactNode }) {
  const { data: me } = useMe()
  return me?.isAdmin ? children : <Navigate to="/" replace />
}
