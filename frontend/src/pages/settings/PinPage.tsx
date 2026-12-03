import { KeyRound, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { authApi } from '@/api'
import { Button, Card, Input, PageHeader } from '@/components/ui'
import { useAction } from '@/hooks/useAction'
import { useAuth } from '@/hooks/useAuth'

export default function PinPage() {
  const { user, refreshMe } = useAuth()
  const [pin, setPin] = useState('')
  const [confirmPin, setConfirmPin] = useState('')
  const save = useAction(() => authApi.setPin(pin), {
    success: 'PIN definido',
    onSuccess: () => {
      setPin('')
      setConfirmPin('')
      void refreshMe()
    },
  })
  const valid = /^\d{4,6}$/.test(pin)
  const mismatch = confirmPin.length > 0 && confirmPin !== pin
  const digits = (v: string) => v.replace(/\D/g, '').slice(0, 6)

  return (
    <>
      <PageHeader title="Meu PIN" subtitle="Usado para confirmar ações sensíveis: abrir e fechar o caixa, assinar e excluir prontuários." />
      <Card className="max-w-md p-6">
        <div className="mb-5 flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            {user?.has_pin ? <ShieldCheck className="size-5" /> : <KeyRound className="size-5" />}
          </span>
          <div>
            <p className="text-sm font-medium">{user?.has_pin ? 'Você já tem um PIN' : 'Você ainda não tem PIN'}</p>
            <p className="text-xs text-slate-500">{user?.has_pin ? 'Defina um novo para substituir o atual.' : 'Escolha de 4 a 6 números.'}</p>
          </div>
        </div>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            if (valid && pin === confirmPin) save.mutate()
          }}
        >
          <Input label="Novo PIN" type="password" inputMode="numeric" autoComplete="new-password" className="tracking-[0.4em]" value={pin} onChange={(e) => setPin(digits(e.target.value))} hint="4 a 6 dígitos" />
          <Input label="Confirme o PIN" type="password" inputMode="numeric" autoComplete="new-password" className="tracking-[0.4em]" value={confirmPin} onChange={(e) => setConfirmPin(digits(e.target.value))} hint={mismatch ? <span className="text-red-500">Os PINs não conferem</span> : undefined} />
          <Button type="submit" className="w-full" loading={save.isPending} disabled={!valid || pin !== confirmPin}>
            Salvar PIN
          </Button>
        </form>
      </Card>
    </>
  )
}
