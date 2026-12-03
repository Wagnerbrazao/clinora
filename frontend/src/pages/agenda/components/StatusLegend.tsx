import { APPOINTMENT_STATUS } from '@/lib/labels'

export function StatusLegend() {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1.5 px-4 py-3 text-[11px] text-slate-500">
      {Object.entries(APPOINTMENT_STATUS).map(([k, s]) => (
        <span key={k} className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm" style={{ backgroundColor: s.color }} />
          {s.label}
        </span>
      ))}
    </div>
  )
}
