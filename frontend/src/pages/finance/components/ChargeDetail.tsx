import { Ban, CheckCircle2, ExternalLink, QrCode } from 'lucide-react'
import { chargesApi } from '@/api'
import { Badge, Button, CopyButton, Drawer } from '@/components/ui'
import { useAction } from '@/hooks/useAction'
import { useAuth } from '@/hooks/useAuth'
import { brl, date, dateTime } from '@/lib/format'
import { CHARGE_STATUS, PAYMENT_METHODS } from '@/lib/labels'
import type { Charge } from '@/types'

export function ChargeDetail({ charge, onClose, onChange }: { charge: Charge | null; onClose: () => void; onChange: (c: Charge) => void }) {
  const { can } = useAuth()
  const inv = [['charges'], ['transactions'], ['finance'], ['dashboard']]
  const paid = useAction(chargesApi.paid, { success: 'Pagamento confirmado', invalidate: inv, onSuccess: onChange })
  const cancel = useAction(chargesApi.cancel, { success: 'Cobrança cancelada', invalidate: inv, onSuccess: onChange })
  const open = charge && ['PENDING', 'OVERDUE'].includes(charge.status)
  return (
    <Drawer
      open={!!charge}
      onClose={onClose}
      title={charge?.patient_name}
      subtitle={charge?.description}
      footer={
        charge && open && can('charges:write') ? (
          <>
            <Button variant="danger" icon={<Ban className="size-4" />} loading={cancel.isPending} onClick={() => confirm('Cancelar esta cobrança?') && cancel.mutate(charge.id)}>
              Cancelar
            </Button>
            <Button icon={<CheckCircle2 className="size-4" />} loading={paid.isPending} onClick={() => paid.mutate(charge.id)}>
              Simular pagamento
            </Button>
          </>
        ) : undefined
      }
    >
      {charge && (
        <div className="space-y-5">
          <div>
            <p className="text-xs text-slate-500">Valor</p>
            <p className="text-3xl font-semibold tracking-tight tabular-nums">{brl(charge.amount_cents)}</p>
            <div className="mt-2 flex items-center gap-2">
              <Badge tone={CHARGE_STATUS[charge.status]} dot>{charge.status_label}</Badge>
              <span className="text-xs text-slate-400">{PAYMENT_METHODS[charge.method]}{charge.installments > 1 && ` · ${charge.installments}x`}</span>
            </div>
          </div>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div><dt className="text-xs text-slate-400">Vencimento</dt><dd>{date(charge.due_date)}</dd></div>
            <div><dt className="text-xs text-slate-400">Pago em</dt><dd>{dateTime(charge.paid_at)}</dd></div>
            <div><dt className="text-xs text-slate-400">Gateway</dt><dd>{charge.gateway}</dd></div>
            <div><dt className="text-xs text-slate-400">Lembretes enviados</dt><dd>{charge.reminders_sent}</dd></div>
          </dl>
          {charge.pix_code && (
            <div className="rounded-xl border border-slate-200 p-4">
              <p className="mb-2 flex items-center gap-2 text-xs font-medium text-slate-600"><QrCode className="size-4 text-brand-500" /> Pix copia e cola</p>
              <p className="mb-3 rounded-lg bg-slate-50 p-2.5 font-mono text-[11px] break-all text-slate-600">{charge.pix_code}</p>
              <CopyButton text={charge.pix_code} label="Copiar código Pix" />
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            {charge.boleto_url && (
              <a href={charge.boleto_url} target="_blank" rel="noreferrer"><Button size="sm" variant="secondary" icon={<ExternalLink className="size-3.5" />}>Abrir boleto</Button></a>
            )}
            {charge.payment_url && (
              <>
                <a href={charge.payment_url} target="_blank" rel="noreferrer"><Button size="sm" variant="secondary" icon={<ExternalLink className="size-3.5" />}>Link de pagamento</Button></a>
                <CopyButton text={charge.payment_url} label="Copiar link" />
              </>
            )}
          </div>
        </div>
      )}
    </Drawer>
  )
}
