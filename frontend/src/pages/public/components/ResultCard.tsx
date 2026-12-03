import { CheckCircle2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { Card } from '@/components/ui'

export function ResultCard({ title, description }: { title: string; description?: ReactNode }) {
  return (
    <Card className="animate-fade-in p-10 text-center">
      <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-full bg-emerald-50">
        <CheckCircle2 className="size-9 text-emerald-500" />
      </div>
      <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
      {description && <p className="mt-2 text-sm text-slate-500">{description}</p>}
    </Card>
  )
}
