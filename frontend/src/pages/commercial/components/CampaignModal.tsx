import { useState } from 'react'
import { campaignsApi } from '@/api'
import { Button, Input, Modal, Textarea } from '@/components/ui'
import { useAction } from '@/hooks/useAction'
import type { Campaign } from '@/types'

export function CampaignModal({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (c: Campaign) => void }) {
  return open ? <CampaignForm onClose={onClose} onCreated={onCreated} /> : null
}

function CampaignForm({ onClose, onCreated }: { onClose: () => void; onCreated: (c: Campaign) => void }) {
  const [name, setName] = useState('')
  const [message, setMessage] = useState('Olá, {nome}! ')
  const [tags, setTags] = useState('')
  const [source, setSource] = useState('')
  const [inactive, setInactive] = useState('')
  const create = useAction(campaignsApi.create, {
    success: 'Campanha criada como rascunho',
    invalidate: [['campaigns']],
    onSuccess: (c) => { onCreated(c); onClose() },
  })
  const submit = () => {
    const audience: Campaign['audience'] = {}
    const t = tags.split(',').map((s) => s.trim()).filter(Boolean)
    if (t.length) audience.tags = t
    if (source.trim()) audience.source = source.trim()
    if (Number(inactive) > 0) audience.inactive_days = Number(inactive)
    create.mutate({ name, message, audience })
  }
  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title="Nova campanha"
      subtitle="Mensagem em massa pelo WhatsApp da clínica"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button loading={create.isPending} disabled={!name.trim() || message.trim().length < 5} onClick={submit}>Criar rascunho</Button>
        </>
      }
    >
      <div className="space-y-4">
        <Input label="Nome da campanha" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Reativação de pacientes" autoFocus />
        <Textarea label="Mensagem" rows={5} value={message} onChange={(e) => setMessage(e.target.value)} hint="Use {nome} para inserir o primeiro nome do paciente." />
        <div>
          <p className="mb-2 text-xs font-semibold text-slate-700">Público</p>
          <div className="grid gap-3 sm:grid-cols-3">
            <Input label="Tags (separadas por vírgula)" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="vip, estética" />
            <Input label="Origem" value={source} onChange={(e) => setSource(e.target.value)} placeholder="Instagram" />
            <Input label="Sem consulta há (dias)" type="number" min={0} value={inactive} onChange={(e) => setInactive(e.target.value)} placeholder="180" />
          </div>
          <p className="mt-2 text-xs text-slate-400">Sem filtros, a campanha vai para todos os pacientes com telefone.</p>
        </div>
      </div>
    </Modal>
  )
}
