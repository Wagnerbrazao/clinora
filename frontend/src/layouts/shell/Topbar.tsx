import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { aiApi } from '@/api'
import { useAuth } from '@/hooks/useAuth'
import { AssistantCommand } from './AssistantCommand'
import { ClinicMenu } from './ClinicMenu'

export function Topbar() {
  const { can } = useAuth()
  const { data: stats } = useQuery({ queryKey: ['ai', 'stats'], queryFn: aiApi.stats, enabled: can('ai:approve'), refetchInterval: 30_000 })
  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-slate-200/70 bg-canvas/85 px-4 backdrop-blur md:px-6">
      <div className="flex flex-1 items-center">
        <AssistantCommand />
      </div>
      {can('ai:approve') && (
        <Link
          to="/ia"
          className={
            stats?.pending
              ? 'flex items-center gap-2 rounded-full bg-ink px-3.5 py-1.5 text-xs font-medium text-white hover:bg-ink-soft'
              : 'hidden items-center gap-2 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-50 sm:flex'
          }
        >
          {stats?.pending ? <span className="signal-dot" /> : <span className="size-2 rounded-full bg-brand-500" />}
          {stats?.pending ? (
            <>
              <span className="hidden sm:inline">Aguardando você</span>
              <span className="tabular-nums">{stats.pending}</span>
            </>
          ) : (
            'IA em dia'
          )}
        </Link>
      )}
      <ClinicMenu />
    </header>
  )
}
