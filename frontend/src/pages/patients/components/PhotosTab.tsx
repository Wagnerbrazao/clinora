import { Columns2, ImagePlus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { photosApi } from '@/api'
import { Badge, Button, Card, EmptyState, Input, Modal } from '@/components/ui'
import { useAction } from '@/hooks/useAction'
import { cn } from '@/lib/cn'
import { date } from '@/lib/format'
import type { ClinicalPhoto } from '@/types'

interface Props {
  patientId: number
  items: ClinicalPhoto[]
  canWrite: boolean
}

/** Fotos antes/depois com comparação lado a lado de duas fotos selecionadas. */
export function PhotosTab({ patientId, items, canWrite }: Props) {
  const [selected, setSelected] = useState<number[]>([])
  const [adding, setAdding] = useState(false)
  const remove = useAction(photosApi.remove, { success: 'Foto removida', invalidate: [['patients', patientId]] })
  const toggle = (id: number) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s.slice(-1), id]))
  const compare = selected.map((id) => items.find((p) => p.id === id)).filter(Boolean) as ClinicalPhoto[]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-500">Selecione duas fotos para comparar lado a lado.</p>
        {canWrite && (
          <Button size="sm" icon={<ImagePlus className="size-4" />} onClick={() => setAdding(true)}>
            Adicionar foto
          </Button>
        )}
      </div>

      {compare.length === 2 && (
        <Card className="p-4">
          <p className="mb-3 flex items-center gap-2 text-sm font-semibold">
            <Columns2 className="size-4 text-brand-500" /> Comparação
          </p>
          <div className="grid grid-cols-2 gap-3">
            {compare.map((p) => (
              <figure key={p.id}>
                <img src={p.image_url} alt={p.label} className="aspect-[3/4] w-full rounded-xl bg-slate-100 object-cover" />
                <figcaption className="mt-2 text-center text-xs text-slate-500">
                  <span className="font-medium text-slate-700">{p.label || 'Sem rótulo'}</span> · {date(p.taken_at ?? p.created_at)}
                </figcaption>
              </figure>
            ))}
          </div>
        </Card>
      )}

      {!items.length ? (
        <EmptyState icon={<ImagePlus className="size-5" />} title="Nenhuma foto" description="Registre fotos de antes e depois do tratamento." />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((p) => (
            <div key={p.id} className={cn('group relative overflow-hidden rounded-2xl border-2 bg-white', selected.includes(p.id) ? 'border-brand-500' : 'border-transparent')}>
              <button onClick={() => toggle(p.id)} className="block w-full">
                <img src={p.image_url} alt={p.label} className="aspect-square w-full bg-slate-100 object-cover" />
              </button>
              <div className="flex items-center justify-between px-3 py-2">
                <div className="min-w-0">
                  {p.label && <Badge tone="blue">{p.label}</Badge>}
                  <p className="mt-0.5 text-[11px] text-slate-400">{date(p.taken_at ?? p.created_at)}</p>
                </div>
                {canWrite && (
                  <button onClick={() => remove.mutate(p.id)} className="rounded p-1 text-slate-300 hover:bg-red-50 hover:text-red-500" aria-label="Remover">
                    <Trash2 className="size-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      {adding && <AddPhotoModal patientId={patientId} onClose={() => setAdding(false)} />}
    </div>
  )
}

function AddPhotoModal({ patientId, onClose }: { patientId: number; onClose: () => void }) {
  const [url, setUrl] = useState('')
  const [label, setLabel] = useState('antes')
  const [takenAt, setTakenAt] = useState('')
  const [notes, setNotes] = useState('')
  const create = useAction(photosApi.create, { success: 'Foto adicionada', invalidate: [['patients', patientId]], onSuccess: onClose })
  return (
    <Modal
      open
      onClose={onClose}
      title="Adicionar foto"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            disabled={!url}
            loading={create.isPending}
            onClick={() => create.mutate({ patient: patientId, image_url: url, label, taken_at: takenAt || null, notes })}
          >
            Salvar
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <Input label="URL da imagem" placeholder="https://…" value={url} onChange={(e) => setUrl(e.target.value)} />
        {url && <img src={url} alt="" className="h-40 rounded-xl bg-slate-100 object-cover" />}
        <div className="grid grid-cols-2 gap-3">
          <Input label="Rótulo" placeholder="antes, depois, sessão 2" value={label} onChange={(e) => setLabel(e.target.value)} />
          <Input label="Data" type="date" value={takenAt} onChange={(e) => setTakenAt(e.target.value)} />
        </div>
        <Input label="Observações" value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>
    </Modal>
  )
}
