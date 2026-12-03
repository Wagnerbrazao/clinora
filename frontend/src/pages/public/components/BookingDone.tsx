import { CalendarCheck, CheckCircle2, Stethoscope } from 'lucide-react'
import { Card } from '@/components/ui'
import { dateLong, time } from '@/lib/format'

export function BookingDone({ clinic, startsAt, professional, service }: { clinic: string; startsAt: string; professional: string; service?: string }) {
  return (
    <Card className="animate-fade-in p-8 text-center">
      <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-full bg-emerald-50">
        <CheckCircle2 className="size-9 text-emerald-500" />
      </div>
      <h2 className="text-xl font-semibold tracking-tight">Consulta agendada!</h2>
      <p className="mt-1 text-sm text-slate-500">Você receberá a confirmação pelo WhatsApp.</p>
      <div className="mx-auto mt-6 max-w-sm space-y-3 rounded-2xl bg-slate-50 p-5 text-left text-sm">
        <p className="flex items-center gap-3">
          <CalendarCheck className="size-4 text-brand-500" />
          <span>
            <span className="capitalize">{dateLong(startsAt)}</span> às <b>{time(startsAt)}</b>
          </span>
        </p>
        <p className="flex items-center gap-3">
          <Stethoscope className="size-4 text-brand-500" />
          <span>
            {professional}
            {service && <span className="text-slate-500"> · {service}</span>}
          </span>
        </p>
      </div>
      <p className="mt-6 text-xs text-slate-400">{clinic}</p>
    </Card>
  )
}
