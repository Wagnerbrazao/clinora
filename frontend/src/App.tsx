import { Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { PageLoader } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { AppLayout } from '@/layouts/AppLayout'
import { RequireAuth, RequirePerm } from '@/layouts/guards'
import { firstAllowedPath } from '@/layouts/nav'
import { APP_ROUTES, PUBLIC_ROUTES as P } from '@/routes'

function Home() {
  const { can } = useAuth()
  const Dashboard = APP_ROUTES[0].page
  return can('dashboard:read') ? <Dashboard /> : <Navigate to={firstAllowedPath(can)} replace />
}

export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/site" element={<P.site />} />
        <Route path="/login" element={<P.login />} />
        <Route path="/cadastro" element={<P.signup />} />
        <Route path="/agendar/:slug" element={<P.booking />} />
        <Route path="/formulario/:token" element={<P.form />} />
        <Route path="/pesquisa/:token" element={<P.survey />} />
        <Route element={<RequireAuth />}>
          <Route path="/painel" element={<P.panel />} />
          <Route element={<AppLayout />}>
            <Route path="/" element={<Home />} />
            {APP_ROUTES.slice(1).map(({ path, page: Page, perm }) => (
              <Route
                key={path}
                path={path}
                element={
                  <RequirePerm perm={perm}>
                    <Page />
                  </RequirePerm>
                }
              />
            ))}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  )
}
