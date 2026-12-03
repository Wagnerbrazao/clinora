import { DoorOpen, Stethoscope } from 'lucide-react'
import { cn } from '@/lib/cn'
import { time } from '@/lib/format'
import type { PanelCall } from '@/types'

export function CurrentCall({ call, flash }: { call: PanelCall | null; flash: boolean }) {
  if (!call) {
    return (
      <div className="flex h-full flex-col items-center justify-center rounded-[2rem] bg-white/10 p-10 text-center ring-1 ring-white/15">
        <p className="text-3xl font-medium text-white/70">Aguardando a próxima chamada</p>
        <p className="mt-3 text-lg text-white/50">Fique atento ao seu nome no painel</p>
      </div>
    )
  }
  return (
    <div
      key={call.id}
      className={cn(
        'flex h-full flex-col justify-center rounded-[2rem] bg-white p-10 text-slate-900 shadow-2xl shadow-brand-900/40 transition-all duration-500 md:p-14',
        flash && 'animate-pulse ring-8 ring-amber-300',
      )}
    >
      <p className="text-xl font-semibold tracking-widest text-brand-500 uppercase">Chamando agora</p>
      <h1 className="mt-4 text-6xl leading-tight font-bold tracking-tight break-words md:text-8xl">{call.patient}</h1>
      <div className="mt-10 flex flex-wrap items-center gap-x-10 gap-y-4">
        <span className="flex items-center gap-4 text-4xl font-semibold text-brand-600 md:text-6xl">
          <DoorOpen className="size-12 md:size-16" /> {call.room}
        </span>
        <span className="flex items-center gap-3 text-2xl text-slate-500 md:text-3xl">
          <Stethoscope className="size-8" /> {call.professional}
        </span>
      </div>
      <p className="mt-8 text-lg text-slate-400">Chamado às {time(call.called_at)}</p>
    </div>
  )
}
