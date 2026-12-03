import { useQuery } from '@tanstack/react-query'
import { Tv } from 'lucide-react'
import { useState } from 'react'
import { appointmentsApi } from '@/api'
import { AppointmentDrawer } from '@/components/appointments/AppointmentDrawer'
import { ReceiveModal } from '@/components/appointments/ReceiveModal'
import { Button, PageHeader, PageLoader } from '@/components/ui'
import { useAction } from '@/hooks/useAction'
import { useNow } from '@/hooks/useNow'
import { dateLong } from '@/lib/format'
import type { Appointment, AppointmentStatus, ReceptionBoard } from '@/types'
import { CallModal } from './components/CallModal'
import { ReceptionCard } from './components/ReceptionCard'

const COLUMNS: { key: keyof ReceptionBoard; label: string; color: string }[] = [
  { key: 'upcoming', label: 'Próximos', color: '#94a3b8' },
  { key: 'waiting', label: 'Sala de espera', color: '#f59e0b' },
  { key: 'called', label: 'Chamados', color: '#8b5cf6' },
  { key: 'in_progress', label: 'Em atendimento', color: '#0ea5e9' },
  { key: 'done', label: 'Concluídos', color: '#10b981' },
]

export default function ReceptionPage() {
  const now = useNow(60_000)
  const [openId, setOpenId] = useState<number | null>(null)
  const [calling, setCalling] = useState<Appointment | null>(null)
  const [receiving, setReceiving] = useState<Appointment | null>(null)
  const { data, isLoading } = useQuery({ queryKey: ['reception'], queryFn: appointmentsApi.reception, refetchInterval: 15_000 })

  const status = useAction(({ id, target, room }: { id: number; target: AppointmentStatus; room?: string }) => appointmentsApi.setStatus(id, target, room), {
    success: (a) => `${a.patient_name}: ${a.status_label.toLowerCase()}`,
    invalidate: [['reception'], ['appointments'], ['dashboard']],
    onSuccess: () => setCalling(null),
  })

  if (isLoading || !data) return <PageLoader />
  const busyId = status.isPending ? status.variables?.id : undefined

  return (
    <>
      <PageHeader
        title="Recepção"
        subtitle={`${dateLong(now).replace(/^./, (c) => c.toUpperCase())} · ${data.missed.length === 0 ? 'nenhuma falta ou cancelamento' : data.missed.length === 1 ? '1 falta ou cancelamento' : `${data.missed.length} faltas ou cancelamentos`}`}
        actions={
          <a href="/painel" target="_blank" rel="noreferrer">
            <Button variant="secondary" icon={<Tv className="size-4" />}>
              Abrir painel da TV
            </Button>
          </a>
        }
      />
      <div className="scrollbar-thin -mx-4 flex gap-4 overflow-x-auto px-4 pb-4 md:mx-0 md:px-0">
        {COLUMNS.map((col) => {
          const items = data[col.key]
          return (
            <section key={col.key} className="flex w-72 shrink-0 flex-col rounded-2xl bg-slate-100/70 p-2 xl:w-auto xl:min-w-0 xl:flex-1 xl:shrink xl:basis-0">
              <header className="flex items-center gap-2 px-2 py-2">
                <span className="size-2 rounded-full" style={{ backgroundColor: col.color }} />
                <h2 className="truncate font-sans text-sm font-semibold text-slate-800">{col.label}</h2>
                <span className="ml-auto rounded-full bg-white px-2 text-xs font-medium text-slate-500">{items.length}</span>
              </header>
              <div className="flex min-h-24 flex-col gap-2">
                {items.map((a) => (
                  <ReceptionCard
                    key={a.id}
                    appt={a}
                    busy={busyId === a.id}
                    onOpen={(x) => setOpenId(x.id)}
                    onCall={setCalling}
                    onReceive={setReceiving}
                    onStatus={(x, target) => status.mutate({ id: x.id, target })}
                  />
                ))}
                {!items.length && <p className="px-2 py-6 text-center text-xs text-slate-400">Ninguém aqui agora</p>}
              </div>
            </section>
          )
        })}
      </div>
      <CallModal appt={calling} loading={status.isPending} onClose={() => setCalling(null)} onConfirm={(room) => calling && status.mutate({ id: calling.id, target: 'CALLED', room })} />
      <ReceiveModal appt={receiving} onClose={() => setReceiving(null)} />
      <AppointmentDrawer appointmentId={openId} onClose={() => setOpenId(null)} />
    </>
  )
}
