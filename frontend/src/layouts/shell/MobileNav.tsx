import { NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { cn } from '@/lib/cn'
import { MODULES, moduleForPath, visiblePages } from '../nav'

/** Celular/tablet: módulos numa barra inferior… */
export function MobileTabBar() {
  const { can } = useAuth()
  const { pathname } = useLocation()
  const active = moduleForPath(pathname)
  const mods = MODULES.filter((m) => visiblePages(m, can).length > 0)
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t border-white/10 bg-ink pb-[env(safe-area-inset-bottom)] md:hidden">
      {mods.map((m) => {
        const Icon = m.icon
        const on = active.key === m.key
        return (
          <NavLink key={m.key} to={visiblePages(m, can)[0].path} className="relative flex flex-1 flex-col items-center gap-1 py-2.5">
            {on && <span className="absolute top-0 h-[3px] w-8 rounded-b-full bg-signal" />}
            <Icon className={cn('size-5', on ? 'text-white' : 'text-white/45')} />
            <span className={cn('text-[10px]', on ? 'text-white' : 'text-white/45')}>{m.label}</span>
          </NavLink>
        )
      })}
    </nav>
  )
}

/** …e as páginas do módulo como pílulas roláveis (em telas largas isso fica na barra lateral). */
export function SubNav() {
  const { can } = useAuth()
  const { pathname } = useLocation()
  const pages = visiblePages(moduleForPath(pathname), can)
  if (pages.length < 2) return null
  return (
    <div className="scrollbar-thin -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 md:-mx-8 md:px-8 xl:hidden">
      {pages.map((p) => (
        <NavLink
          key={p.path}
          to={p.path}
          end={p.end}
          className={({ isActive }) =>
            cn(
              'shrink-0 rounded-full border px-3.5 py-1.5 text-sm whitespace-nowrap transition-colors',
              isActive ? 'border-ink bg-ink text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300',
            )
          }
        >
          {p.label}
        </NavLink>
      ))}
    </div>
  )
}
