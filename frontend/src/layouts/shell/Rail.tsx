import { NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { cn } from '@/lib/cn'
import { MODULES, moduleForPath, visiblePages } from '../nav'
import { LogoMark } from './Logo'

/** Trilho de ícones com os módulos. */
export function Rail() {
  const { can } = useAuth()
  const { pathname } = useLocation()
  const active = moduleForPath(pathname)
  const mods = MODULES.filter((m) => visiblePages(m, can).length > 0)
  const main = mods.filter((m) => m.key !== 'configuracoes')
  const settings = mods.find((m) => m.key === 'configuracoes')

  const item = (m: (typeof MODULES)[number]) => {
    const to = visiblePages(m, can)[0].path
    const Icon = m.icon
    const on = active.key === m.key
    return (
      <NavLink key={m.key} to={to} className="group relative flex w-full flex-col items-center gap-1 py-1.5">
        {on && <span className="absolute top-1/2 left-0 h-7 w-[3px] -translate-y-1/2 rounded-r-full bg-signal" />}
        <span className={cn('flex size-10 items-center justify-center rounded-xl transition-colors', on ? 'bg-white/10 text-white' : 'text-white/45 group-hover:bg-white/5 group-hover:text-white/85')}>
          <Icon className="size-5" />
        </span>
        <span className={cn('text-[10px] font-medium', on ? 'text-white' : 'text-white/45')}>{m.label}</span>
      </NavLink>
    )
  }

  return (
    <nav className="hidden w-[76px] shrink-0 flex-col md:flex items-center bg-ink py-4">
      <NavLink to="/" className="mb-5">
        <LogoMark inverted />
      </NavLink>
      <div className="flex w-full flex-1 flex-col gap-1">{main.map(item)}</div>
      {settings && <div className="w-full">{item(settings)}</div>}
    </nav>
  )
}
