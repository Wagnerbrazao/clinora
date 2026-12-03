import { useQuery } from '@tanstack/react-query'
import { Volume2, VolumeX } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { appointmentsApi } from '@/api'
import { useAuth } from '@/hooks/useAuth'
import { useNow } from '@/hooks/useNow'
import { LogoMark } from '@/layouts/shell/Logo'
import { CallHistory } from './components/CallHistory'
import { playChime, unlockAudio } from './components/chime'
import { CurrentCall } from './components/CurrentCall'

/** TV da sala de espera: chamada atual em destaque + histórico. Atualiza a cada 5s. */
export default function CallPanelPage() {
  const { user } = useAuth()
  const now = useNow(1000)
  const [sound, setSound] = useState(false)
  const [flash, setFlash] = useState(false)
  const { data } = useQuery({ queryKey: ['panel'], queryFn: appointmentsApi.panel, refetchInterval: 5000, refetchIntervalInBackground: true })
  const lastId = useRef<number | null | undefined>(undefined)
  const soundRef = useRef(false)
  useEffect(() => {
    soundRef.current = sound
  }, [sound])

  const currentId = data?.current?.id ?? null
  useEffect(() => {
    if (data === undefined) return
    const prev = lastId.current
    lastId.current = currentId
    // Primeiro carregamento não toca; só quando muda a chamada.
    if (prev === undefined || currentId === null || prev === currentId) return
    if (soundRef.current) playChime()
    setFlash(true)
    const t = setTimeout(() => setFlash(false), 4000)
    return () => clearTimeout(t)
  }, [currentId, data])

  return (
    <div className="flex min-h-full flex-col bg-gradient-to-br from-brand-600 via-brand-700 to-brand-900 p-6 text-white md:p-10">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <LogoMark className="size-12 from-white/30 to-white/10 shadow-none" />
          <div>
            <p className="text-2xl font-semibold">{user?.clinic?.name ?? 'Clinora'}</p>
            <p className="text-sm text-white/60">Painel de chamadas</p>
          </div>
        </div>
        <div className="flex items-center gap-4 sm:gap-6">
          <button
            onClick={() => setSound((s) => (s ? false : unlockAudio()))}
            className="flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm text-white/80 ring-1 ring-white/20 hover:bg-white/20"
          >
            {sound ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
            {sound ? 'Som ativado' : 'Ativar som'}
          </button>
          <div className="text-right">
            <p className="text-4xl font-semibold tabular-nums sm:text-5xl">{now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</p>
            <p className="text-sm text-white/60 first-letter:uppercase">{now.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          </div>
        </div>
      </header>
      <div className="grid flex-1 gap-6 lg:grid-cols-[2fr_1fr]">
        <CurrentCall call={data?.current ?? null} flash={flash} />
        <CallHistory calls={data?.history ?? []} />
      </div>
    </div>
  )
}
