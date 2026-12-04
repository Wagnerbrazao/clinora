import { useQuery } from '@tanstack/react-query'
import { CalendarCheck, CalendarClock, Clock, TrendingUp, Wallet } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { dashboardApi } from '@/api'
import { AppointmentDrawer } from '@/components/appointments/AppointmentDrawer'
import { Delta, Kpi, Money, PageHeader, PageLoader } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { useNow } from '@/hooks/useNow'
import { brl, dateLong } from '@/lib/format'
import { AiSuggestionsCard } from './components/AiSuggestionsCard'
import { ByProfessional } from './components/ByProfessional'
import { NpsCard } from './components/NpsCard'
import { TodayAgenda } from './components/TodayAgenda'

function greeting(now: Date) {
  const h = now.getHours()
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'
}

export default function DashboardPage() {
  const { user, can } = useAuth()
  const now = useNow(60_000)
  const navigate = useNavigate()
  const [openId, setOpenId] = useState<number | null>(null)
  const { data, isLoading } = useQuery({ queryKey: ['dashboard'], queryFn: dashboardApi.get, refetchInterval: 30_000 })

  if (isLoading || !data) return <PageLoader />
  const { today, attendance, revenue } = data

  return (
    <>
      <PageHeader title={`${greeting(now)}, ${user?.name.split(' ')[0] ?? ''}`} subtitle={dateLong(now).replace(/^./, (c) => c.toUpperCase())} />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Kpi
          label="Consultas hoje"
          icon={<CalendarCheck className="size-4" />}
          value={today.appointments}
          hint={`${today.completed} concluídas · ${today.in_progress} em atendimento`}
          onClick={() => navigate('/agenda')}
        />
        <Kpi
          label="Sala de espera"
          icon={<Clock className="size-4" />}
          value={today.waiting}
          hint={today.called ? `${today.called} chamado(s) agora` : 'Ninguém chamado no momento'}
          onClick={can('reception:operate') ? () => navigate('/recepcao') : undefined}
        />
        <Kpi
          label="Comparecimento"
          icon={<TrendingUp className="size-4" />}
          value={attendance.rate === null ? '—' : `${attendance.rate}%`}
          hint={
            <>
              <Delta value={attendance.delta} /> vs. mês anterior
            </>
          }
        />
        {revenue ? (
          <Kpi
            label="Receita prevista"
            icon={<Wallet className="size-4" />}
            value={<Money cents={revenue.forecast_cents} />}
            hint={`${brl(revenue.received_cents)} recebidos · ${data.awaiting_confirmation} a confirmar`}
            onClick={() => navigate('/financeiro')}
          />
        ) : (
          <Kpi
            label="A confirmar"
            icon={<CalendarClock className="size-4" />}
            value={data.awaiting_confirmation}
            hint="Consultas futuras sem confirmação"
            onClick={() => navigate('/agenda')}
          />
        )}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <TodayAgenda items={data.agenda} onOpen={setOpenId} />
        <div className="flex flex-col gap-6">
          {can('ai:approve') && <AiSuggestionsCard pending={data.ai_pending} />}
          <NpsCard nps={data.nps} />
          <ByProfessional rows={data.by_professional} />
        </div>
      </div>

      <AppointmentDrawer appointmentId={openId} onClose={() => setOpenId(null)} />
    </>
  )
}
