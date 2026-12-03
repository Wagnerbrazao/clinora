import { useState } from 'react'
import { Button, Input, Modal } from '@/components/ui'
import type { Appointment } from '@/types'

const ROOMS = ['Consultório 1', 'Consultório 2', 'Consultório 3', 'Sala de procedimentos']

export function CallModal({ appt, loading, onClose, onConfirm }: { appt: Appointment | null; loading: boolean; onClose: () => void; onConfirm: (room: string) => void }) {
  if (!appt) return null
  return <CallForm key={appt.id} appt={appt} loading={loading} onClose={onClose} onConfirm={onConfirm} />
}

function CallForm({ appt, loading, onClose, onConfirm }: { appt: Appointment; loading: boolean; onClose: () => void; onConfirm: (room: string) => void }) {
  const [room, setRoom] = useState(appt.room || localStorage.getItem('clinora.lastRoom') || ROOMS[0])
  const submit = () => {
    localStorage.setItem('clinora.lastRoom', room)
    onConfirm(room)
  }
  return (
    <Modal
      open
      onClose={onClose}
      title={`Chamar ${appt.patient_name}`}
      subtitle="Aparece no painel de chamadas da TV"
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={submit} loading={loading} disabled={!room.trim()}>
            Chamar no painel
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <Input label="Sala" value={room} onChange={(e) => setRoom(e.target.value)} autoFocus />
        <div className="flex flex-wrap gap-1.5">
          {ROOMS.map((r) => (
            <button key={r} onClick={() => setRoom(r)} className={`rounded-full border px-2.5 py-1 text-xs ${room === r ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
              {r}
            </button>
          ))}
        </div>
      </div>
    </Modal>
  )
}
