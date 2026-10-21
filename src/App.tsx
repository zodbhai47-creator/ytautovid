import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from '@/providers/AuthProvider'
import { ToastProvider } from '@/components/ui'
import { AppShell } from '@/components/layout/AppShell'
import { ProtectedRoute } from '@/components/layout/ProtectedRoute'
import { LoginPage } from '@/pages/LoginPage'
import { DashboardPage } from '@/pages/DashboardPage'
import { ProjectPage } from '@/pages/ProjectPage'
import { EditorPage } from '@/pages/EditorPage'
import { LibraryPage } from '@/pages/LibraryPage'
import { StylesPage } from '@/pages/StylesPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { NotFoundPage } from '@/pages/NotFoundPage'

/** Dev-only render lab. The production build removes both the route and its chunk. */
const RenderLabPage = import.meta.env.DEV
  ? lazy(() =>
      import('@/pages/RenderLabPage').then((module) => ({ default: module.RenderLabPage })),
    )
  : null

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route element={<ProtectedRoute />}>
              {RenderLabPage ? (
                <Route
                  path="/dev/render"
                  element={
                    <Suspense fallback={<div className="min-h-screen bg-void" />}>
                      <RenderLabPage />
                    </Suspense>
                  }
                />
              ) : null}
              <Route path="/editor/:id" element={<EditorPage />} />
              <Route element={<AppShell />}>
                <Route index element={<DashboardPage />} />
                <Route path="project/:id" element={<ProjectPage />} />
                <Route path="library" element={<LibraryPage />} />
                <Route path="styles" element={<StylesPage />} />
                <Route path="settings" element={<SettingsPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Route>
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
