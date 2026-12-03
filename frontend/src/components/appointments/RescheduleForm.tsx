import { useState } from 'react'
import { appointmentsApi } from '@/api'
import { Button, Input, Select } from '@/components/ui'
import { useAction } from '@/hooks/useAction'
import { useProfessionals } from '@/hooks/useLookups'
import { isoDay } from '@/lib/format'
import type { Appointment } from '@/types'
import { SlotPicker } from './SlotPicker'

export function RescheduleForm({ appt, onDone }: { appt: Appointment; onDone: (a: Appointment) => void }) {
  const { data: professionals = [] } = useProfessionals()
  const [prof, setProf] = useState(appt.professional)
  const [day, setDay] = useState(isoDay(new Date(appt.starts_at)))
  const [slot, setSlot] = useState<string | null>(null)
  const duration = Math.round((new Date(appt.ends_at).getTime() - new Date(appt.starts_at).getTime()) / 60000)
  const mut = useAction(({ starts_at }: { starts_at: string }) => appointmentsApi.reschedule(appt.id, starts_at, prof), {
    success: 'Consulta remarcada',
    invalidate: [['appointments'], ['dashboard'], ['reception'], ['slots']],
    onSuccess: onDone,
  })
  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
      <div className="grid grid-cols-2 gap-2">
        <Select label="Profissional" value={prof} onChange={(e) => { setProf(Number(e.target.value)); setSlot(null) }} options={professionals.map((p) => ({ value: p.id, label: p.name }))} />
        <Input label="Nova data" type="date" value={day} onChange={(e) => { setDay(e.target.value); setSlot(null) }} />
      </div>
      <SlotPicker professional={prof} date={day} duration={duration} value={slot} onChange={setSlot} />
      <div className="flex justify-end">
        <Button size="sm" disabled={!slot} loading={mut.isPending} onClick={() => slot && mut.mutate({ starts_at: slot })}>
          Confirmar remarcação
        </Button>
      </div>
    </div>
  )
}
