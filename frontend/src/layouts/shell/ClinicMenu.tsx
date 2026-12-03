import { Building2, ChevronDown, ExternalLink, KeyRound, LogOut, Tv } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Avatar } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { ROLES } from '@/lib/labels'

/** Seletor da clínica + menu do usuário. */
export function ClinicMenu() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const h = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false)
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])
  if (!user) return null
  const item = 'flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-50'
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen((v) => !v)} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white py-1 pr-2.5 pl-1 hover:border-slate-300">
        <span className="flex size-7 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
          <Building2 className="size-4" />
        </span>
        <span className="hidden max-w-40 truncate text-sm font-medium sm:block">{user.clinic?.name}</span>
        <ChevronDown className="size-4 text-slate-400" />
      </button>
      {open && (
        <div className="animate-fade-in absolute right-0 z-40 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl shadow-slate-900/5">
          <div className="flex items-center gap-3 px-3 py-2">
            <Avatar name={user.name} />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{user.name}</p>
              <p className="truncate text-xs text-slate-400">{ROLES[user.role]}</p>
            </div>
          </div>
          <div className="my-1 border-t border-slate-100" />
          {user.clinic && (
            <a className={item} href={`/agendar/${user.clinic.slug}`} target="_blank" rel="noreferrer">
              <ExternalLink className="size-4" /> Página de agendamento
            </a>
          )}
          <a className={item} href="/painel" target="_blank" rel="noreferrer">
            <Tv className="size-4" /> Painel de chamadas (TV)
          </a>
          <Link className={item} to="/configuracoes/pin" onClick={() => setOpen(false)}>
            <KeyRound className="size-4" /> Meu PIN
          </Link>
          <button
            className={`${item} text-red-600 hover:bg-red-50`}
            onClick={() => {
              logout()
              navigate('/login')
            }}
          >
            <LogOut className="size-4" /> Sair
          </button>
        </div>
      )}
    </div>
  )
}
