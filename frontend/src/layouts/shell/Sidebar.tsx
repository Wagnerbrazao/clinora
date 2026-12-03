import { useQuery } from '@tanstack/react-query'
import { NavLink, useLocation } from 'react-router-dom'
import { aiApi } from '@/api'
import { useAuth } from '@/hooks/useAuth'
import { cn } from '@/lib/cn'
import { moduleForPath, visiblePages } from '../nav'

/** Lista de páginas do módulo atual. */
export function Sidebar() {
  const { can } = useAuth()
  const { pathname } = useLocation()
  const mod = moduleForPath(pathname)
  const pages = visiblePages(mod, can)
  const { data: stats } = useQuery({ queryKey: ['ai', 'stats'], queryFn: aiApi.stats, enabled: can('ai:approve'), refetchInterval: 30_000 })

  return (
    <aside className="hidden w-56 shrink-0 flex-col border-r border-slate-200/70 bg-white px-3 py-5 lg:flex">
      <p className="mb-3 px-3 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">{mod.label}</p>
      <div className="flex flex-col gap-0.5">
        {pages.map((p) => {
          const Icon = p.icon
          return (
            <NavLink
              key={p.path}
              to={p.path}
              end={p.end}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition-colors',
                  isActive ? 'bg-brand-50 font-medium text-brand-800' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon className={cn('size-4', isActive ? 'text-brand-600' : 'text-slate-400')} />
                  <span className="flex-1">{p.label}</span>
                  {p.path === '/ia' && !!stats?.pending && <span className="rounded-full bg-ink px-1.5 text-[10px] font-semibold text-signal">{stats.pending}</span>}
                </>
              )}
            </NavLink>
          )
        })}
      </div>
    </aside>
  )
}
