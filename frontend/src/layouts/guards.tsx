import type { ReactNode } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { EmptyState, PageLoader } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { ShieldOff } from 'lucide-react'

export function RequireAuth() {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <PageLoader />
  if (!user) return location.pathname === '/' ? <Navigate to="/site" replace /> : <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <Outlet />
}

export function RequirePerm({ perm, children }: { perm?: string; children: ReactNode }) {
  const { can } = useAuth()
  if (perm && !can(perm)) {
    return <EmptyState icon={<ShieldOff className="size-5" />} title="Sem permissão" description="Seu cargo não tem acesso a esta página. Fale com o administrador da clínica." />
  }
  return <>{children}</>
}
