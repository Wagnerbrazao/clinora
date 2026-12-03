import { useState } from 'react'
import { waitlistApi } from '@/api'
import { PatientPicker, type PickedPatient } from '@/components/patients/PatientPicker'
import { Button, Modal, Select, Textarea } from '@/components/ui'
import { useAction } from '@/hooks/useAction'
import { useProfessionals, useServices } from '@/hooks/useLookups'

const PERIODS = [
  { value: 'manhã', label: 'Manhã' },
  { value: 'tarde', label: 'Tarde' },
  { value: 'qualquer', label: 'Qualquer horário' },
]

export function AddWaitlistModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return open ? <AddForm onClose={onClose} /> : null
}

function AddForm({ onClose }: { onClose: () => void }) {
  const { data: professionals = [] } = useProfessionals()
  const { data: services = [] } = useServices()
  const [patient, setPatient] = useState<PickedPatient | null>(null)
  const [professional, setProfessional] = useState('')
  const [service, setService] = useState('')
  const [period, setPeriod] = useState('qualquer')
  const [notes, setNotes] = useState('')
  const add = useAction(waitlistApi.create, { success: 'Paciente adicionado à lista de espera', invalidate: [['waitlist']], onSuccess: onClose })

  return (
    <Modal
      open
      onClose={onClose}
      title="Adicionar à lista de espera"
      subtitle="A IA sugere o encaixe quando um horário compatível for liberado."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            disabled={!patient}
            loading={add.isPending}
            onClick={() =>
              patient &&
              add.mutate({
                patient: patient.id,
                professional: professional ? Number(professional) : null,
                service: service ? Number(service) : null,
                preferred_period: period,
                notes,
              })
            }
          >
            Adicionar
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <PatientPicker value={patient} onChange={setPatient} />
        <div className="grid gap-3 sm:grid-cols-2">
          <Select
            label="Profissional"
            placeholder="Qualquer profissional"
            value={professional}
            onChange={(e) => setProfessional(e.target.value)}
            options={professionals.filter((p) => p.active).map((p) => ({ value: p.id, label: p.name }))}
          />
          <Select
            label="Serviço"
            placeholder="Qualquer serviço"
            value={service}
            onChange={(e) => setService(e.target.value)}
            options={services.filter((s) => s.active).map((s) => ({ value: s.id, label: s.name }))}
          />
        </div>
        <Select label="Período preferido" value={period} onChange={(e) => setPeriod(e.target.value)} options={PERIODS} />
        <Textarea label="Observações" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>
    </Modal>
  )
}
