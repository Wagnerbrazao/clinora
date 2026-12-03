import { useQuery } from '@tanstack/react-query'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { appointmentsApi, clinicApi } from '@/api'
import { AppointmentDrawer } from '@/components/appointments/AppointmentDrawer'
import { NewAppointmentModal } from '@/components/appointments/NewAppointmentModal'
import { Avatar, Card, EmptyState, PageHeader, Spinner } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { useProfessionals } from '@/hooks/useLookups'
import { cn } from '@/lib/cn'
import { addDays, isoDay, startOfWeek, toDate } from '@/lib/format'
import { AgendaToolbar, type AgendaView } from './components/AgendaToolbar'
import { StatusLegend } from './components/StatusLegend'
import { type GridColumn, HOUR_PX, TimeGrid } from './components/TimeGrid'

export default function AgendaPage() {
  const { can } = useAuth()
  const [view, setView] = useState<AgendaView>('day')
  const [params, setParams] = useSearchParams()
  const day = /^\d{4}-\d{2}-\d{2}$/.test(params.get('date') ?? '') ? (params.get('date') as string) : isoDay()
  const setDay = (d: string) =>
    setParams((p) => {
      p.set('date', d)
      return p
    }, { replace: true })
  const [profFilter, setProfFilter] = useState<number | null>(null)
  const [openId, setOpenId] = useState<number | null>(null)
  const [creating, setCreating] = useState<{ professional?: number; date?: string; time?: string } | null>(null)

  const { data: professionals = [] } = useProfessionals()
  const { data: clinic } = useQuery({ queryKey: ['clinic'], queryFn: clinicApi.get, staleTime: 300_000 })

  const range = useMemo(() => {
    const start = view === 'day' ? toDate(day) : startOfWeek(toDate(day))
    const end = addDays(start, view === 'day' ? 1 : 7)
    return { start, end, from: start.toISOString(), to: end.toISOString() }
  }, [view, day])

  const { data: appts = [], isFetching } = useQuery({
    queryKey: ['appointments', 'range', range.from, range.to, view === 'week' ? profFilter : null],
    queryFn: () => appointmentsApi.list({ from: range.from, to: range.to, professional: view === 'week' ? (profFilter ?? undefined) : undefined }),
    refetchInterval: 30_000,
  })

  const active = professionals.filter((p) => p.active)
  const workingDays = clinic?.working_days ?? [0, 1, 2, 3, 4, 5]
  const closedToday = view === 'day' && !workingDays.includes((toDate(day).getDay() + 6) % 7)
  const columns: GridColumn[] =
    view === 'day'
      ? active.map((p) => ({
          key: String(p.id),
          date: day,
          professional: p.id,
          items: appts.filter((a) => a.professional === p.id),
          header: (
            <div className="flex items-center gap-2">
              <Avatar name={p.name} color={p.color} className="size-7 text-[10px]" />
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold">{p.name}</p>
                <p className="truncate text-[11px] text-slate-400">{p.specialty}</p>
              </div>
            </div>
          ),
        }))
      : Array.from({ length: 7 }, (_, i) => addDays(range.start, i))
          .filter((d) => workingDays.includes((d.getDay() + 6) % 7) || appts.some((a) => isoDay(new Date(a.starts_at)) === isoDay(d)))
          .map((d) => {
          const iso = isoDay(d)
          return {
            key: iso,
            date: iso,
            professional: profFilter ?? undefined,
            items: appts.filter((a) => isoDay(new Date(a.starts_at)) === iso),
            header: (
              <button onClick={() => { setDay(iso); setView('day') }} className="group flex items-center gap-2 text-left" title="Abrir este dia">
                <span className={cn('flex size-8 items-center justify-center rounded-full text-sm font-semibold tabular-nums', iso === isoDay() ? 'bg-brand-600 text-white' : 'text-slate-800 group-hover:bg-slate-100')}>{d.getDate()}</span>
                <span className={cn('text-xs font-medium uppercase', iso === isoDay() ? 'text-brand-700' : 'text-slate-400')}>{d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}</span>
              </button>
            ),
          }
        })

  const startHour = Math.min(clinic?.opening_hour ?? 8, ...appts.map((a) => new Date(a.starts_at).getHours()))
  const endHour = Math.max(clinic?.closing_hour ?? 18, ...appts.map((a) => new Date(a.ends_at).getHours() + 1))
  const canCreate = can('agenda:write')

  // Ao abrir (ou trocar de dia/visão), rola a grade até perto do horário atual.
  const scroller = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = scroller.current
    if (!el) return
    const now = new Date()
    const showsToday = isoDay(now) >= isoDay(range.start) && isoDay(now) < isoDay(range.end)
    el.scrollTop = showsToday ? Math.max(0, ((now.getHours() * 60 + now.getMinutes() - startHour * 60) / 60) * HOUR_PX - 96) : 0
  }, [view, day, startHour, range.start, range.end])

  return (
    <>
      <PageHeader
        title="Agenda"
        subtitle={
          <span className="inline-flex items-center gap-2">
            {appts.filter((a) => a.status !== 'CANCELED').length} consultas no período {isFetching && <Spinner className="size-3.5" />}
          </span>
        }
      />
      <Card className="overflow-hidden">
        <AgendaToolbar
          view={view}
          onView={setView}
          day={day}
          onDay={setDay}
          professionals={active}
          professional={profFilter}
          onProfessional={setProfFilter}
          canCreate={canCreate}
          onCreate={() => setCreating({ date: day })}
        />
        {columns.length === 0 ? (
          <EmptyState title="Nenhum profissional cadastrado" description="Cadastre profissionais em Ajustes → Profissionais para montar a agenda." />
        ) : (
          <div ref={scroller} className="scrollbar-thin max-h-[max(360px,calc(100dvh-290px))] overflow-auto">
            {closedToday && (
              <p className="sticky left-0 border-b border-amber-100 bg-amber-50 px-4 py-2 text-xs text-amber-800">
                A clínica não atende neste dia da semana. Dá para agendar mesmo assim, mas o agendamento online e a IA não oferecem horários.
              </p>
            )}
            <TimeGrid
              columns={columns}
              startHour={startHour}
              endHour={endHour}
              showProfessional={view === 'week' && !profFilter}
              onOpen={setOpenId}
              onEmptyClick={canCreate ? (c, time) => setCreating({ professional: c.professional, date: c.date, time }) : undefined}
            />
          </div>
        )}
        <div className="border-t border-slate-100">
          <StatusLegend />
        </div>
      </Card>
      <AppointmentDrawer appointmentId={openId} onClose={() => setOpenId(null)} />
      <NewAppointmentModal open={creating !== null} onClose={() => setCreating(null)} defaults={creating ?? undefined} />
    </>
  )
}
