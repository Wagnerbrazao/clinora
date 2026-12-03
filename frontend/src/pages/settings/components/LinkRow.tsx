import { ExternalLink } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button, CopyButton } from '@/components/ui'

export function LinkRow({ icon, title, description, url, openable }: { icon: ReactNode; title: string; description: string; url: string; openable?: boolean }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 text-sm font-medium text-slate-900">
        <span className="text-brand-500">{icon}</span>
        {title}
      </div>
      <p className="text-xs text-slate-500">{description}</p>
      <div className="flex items-center gap-2">
        <code className="min-w-0 flex-1 truncate rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">{url}</code>
        <CopyButton text={url} />
        {openable && (
          <a href={url} target="_blank" rel="noreferrer">
            <Button size="sm" variant="soft" icon={<ExternalLink className="size-3.5" />}>Abrir</Button>
          </a>
        )}
      </div>
    </div>
  )
}
