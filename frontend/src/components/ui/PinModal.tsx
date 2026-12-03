import { KeyRound } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { Button } from './Button'
import { Input } from './Field'
import { Modal } from './Modal'

interface Props {
  open: boolean
  title?: string
  description?: string
  loading?: boolean
  onClose: () => void
  onConfirm: (pin: string) => void
}

/** Confirmação de ação sensível com o PIN do usuário. */
export function PinModal({ open, title = 'Confirme com seu PIN', description, loading, onClose, onConfirm }: Props) {
  const { user } = useAuth()
  const [pin, setPin] = useState('')
  const close = () => {
    setPin('')
    onClose()
  }
  return (
    <Modal open={open} onClose={close} title={title} size="sm">
      {user && !user.has_pin ? (
        <div className="space-y-3 text-sm text-slate-600">
          <p>Você ainda não definiu um PIN. Ele é exigido para ações sensíveis como caixa e assinatura de prontuário.</p>
          <Link to="/configuracoes/pin" className="font-medium text-brand-600 hover:underline" onClick={close}>
            Definir meu PIN →
          </Link>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (pin.length >= 4) onConfirm(pin)
          }}
          className="space-y-4"
        >
          {description && <p className="text-sm text-slate-500">{description}</p>}
          <Input
            autoFocus
            type="password"
            inputMode="numeric"
            maxLength={6}
            placeholder="••••"
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
            leading={<KeyRound className="size-4" />}
            className="tracking-[0.4em]"
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={close}>
              Cancelar
            </Button>
            <Button type="submit" loading={loading} disabled={pin.length < 4}>
              Confirmar
            </Button>
          </div>
        </form>
      )}
    </Modal>
  )
}
