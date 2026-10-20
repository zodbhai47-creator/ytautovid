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
import { RenderLabPage } from '@/pages/RenderLabPage'
import { NotFoundPage } from '@/pages/NotFoundPage'

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/dev/render" element={<RenderLabPage />} />
              <Route element={<AppShell />}>
                <Route index element={<DashboardPage />} />
                <Route path="project/:id" element={<ProjectPage />} />
                <Route path="editor/:id" element={<EditorPage />} />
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
