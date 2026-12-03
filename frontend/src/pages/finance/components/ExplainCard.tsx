import { Sparkles, X } from 'lucide-react'
import { Card } from '@/components/ui'

export function ExplainCard({ text, onClose }: { text: string; onClose: () => void }) {
  return (
    <Card className="animate-fade-in mb-6 border-brand-100 bg-gradient-to-br from-brand-50/80 to-white p-5">
      <div className="mb-2 flex items-center justify-between">
        <p className="flex items-center gap-2 text-sm font-semibold text-brand-700">
          <Sparkles className="size-4" /> Análise da IA
        </p>
        <button onClick={onClose} className="text-slate-400 hover:text-slate-600" aria-label="Fechar">
          <X className="size-4" />
        </button>
      </div>
      <p className="text-sm leading-relaxed whitespace-pre-line text-slate-700">{text}</p>
    </Card>
  )
}
