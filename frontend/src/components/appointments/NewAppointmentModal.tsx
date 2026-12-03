import { useQuery } from '@tanstack/react-query'
import { Video } from 'lucide-react'
import { useState } from 'react'
import { appointmentsApi, packagesApi } from '@/api'
import { PatientPicker, type PickedPatient } from '@/components/patients/PatientPicker'
import { Button, Input, Modal, MoneyInput, Segmented, Select, Textarea } from '@/components/ui'
import { useAction } from '@/hooks/useAction'
import { useProfessionals, useServices } from '@/hooks/useLookups'
import { brl, isoDay } from '@/lib/format'
import type { Appointment, AppointmentType } from '@/types'
import { SlotPicker } from './SlotPicker'

interface Props {
  open: boolean
  onClose: () => void
  defaults?: { patient?: PickedPatient | null; professional?: number | null; date?: string; time?: string }
  onCreated?: (a: Appointment) => void
}

export function NewAppointmentModal({ open, onClose, defaults, onCreated }: Props) {
  return open ? <NewAppointmentForm onClose={onClose} defaults={defaults} onCreated={onCreated} /> : null
}

function NewAppointmentForm({ onClose, defaults, onCreated }: Omit<Props, 'open'>) {
  const { data: professionals = [] } = useProfessionals()
  const { data: services = [] } = useServices()
  const [patient, setPatient] = useState<PickedPatient | null>(defaults?.patient ?? null)
  const [professional, setProfessional] = useState<number | null>(defaults?.professional ?? null)
  const [service, setService] = useState<number | null>(null)
  const [pkg, setPkg] = useState<number | null>(null)
  const [day, setDay] = useState(defaults?.date ?? isoDay())
  const [slot, setSlot] = useState<string | null>(null)
  const [type, setType] = useState<AppointmentType>('IN_PERSON')
  const [price, setPrice] = useState<number | null>(null)
  const [notes, setNotes] = useState('')

  const svc = services.find((s) => s.id === service)
  const duration = svc?.duration_min ?? 30
  const { data: packages = [] } = useQuery({
    queryKey: ['packages', { patient: patient?.id }],
    queryFn: () => packagesApi.list({ patient: patient!.id }),
    enabled: Boolean(patient),
  })
  const usable = packages.filter((p) => p.remaining > 0)

  const create = useAction(appointmentsApi.create, {
    success: 'Consulta agendada',
    invalidate: [['appointments'], ['dashboard'], ['reception'], ['slots'], ['patients'], ['packages']],
    onSuccess: (a) => {
      onCreated?.(a)
      onClose()
    },
  })

  const submit = () => {
    if (!patient || !professional || !slot) return
    create.mutate({
      patient: patient.id,
      professional,
      service,
      package: pkg,
      starts_at: slot,
      type,
      notes,
      ...(price !== null && !pkg ? { price_cents: price } : {}),
    })
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Nova consulta"
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={submit} loading={create.isPending} disabled={!patient || !professional || !slot}>
            Agendar
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <PatientPicker value={patient} onChange={setPatient} />
        <div className="grid gap-3 sm:grid-cols-2">
          <Select
            label="Profissional"
            placeholder="Selecione"
            value={professional ?? ''}
            onChange={(e) => {
              setProfessional(e.target.value ? Number(e.target.value) : null)
              setSlot(null)
            }}
            options={professionals.filter((p) => p.active).map((p) => ({ value: p.id, label: `${p.name} · ${p.specialty}` }))}
          />
          <Select
            label="Serviço"
            placeholder="Consulta (30 min)"
            value={service ?? ''}
            onChange={(e) => {
              setService(e.target.value ? Number(e.target.value) : null)
              setSlot(null)
              setPrice(null)
            }}
            options={services.filter((s) => s.active).map((s) => ({ value: s.id, label: `${s.name} · ${s.duration_min} min · ${brl(s.price_cents)}` }))}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
          <Input label="Data" type="date" value={day} onChange={(e) => { setDay(e.target.value); setSlot(null) }} />
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-slate-600">Tipo</span>
            <Segmented
              value={type}
              onChange={setType}
              items={[
                { key: 'IN_PERSON', label: 'Presencial' },
                { key: 'TELEMEDICINE', label: <span className="inline-flex items-center gap-1"><Video className="size-3.5" /> Teleconsulta</span> },
              ]}
            />
          </div>
        </div>
        <div>
          <p className="mb-1.5 text-xs font-medium text-slate-600">Horário livre</p>
          <SlotPicker professional={professional} date={day} duration={duration} value={slot} onChange={setSlot} preferTime={day === defaults?.date ? defaults?.time : undefined} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {usable.length > 0 && (
            <Select
              label="Usar pacote"
              placeholder="Não usar pacote"
              value={pkg ?? ''}
              onChange={(e) => setPkg(e.target.value ? Number(e.target.value) : null)}
              options={usable.map((p) => ({ value: p.id, label: `${p.name} (${p.remaining} restantes)` }))}
            />
          )}
          {!pkg && <MoneyInput label="Valor" value={price ?? svc?.price_cents ?? 0} onChange={setPrice} />}
        </div>
        <Textarea label="Observações" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
      </div>
    </Modal>
  )
}
