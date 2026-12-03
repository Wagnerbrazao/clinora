import { Badge } from '@/components/ui/Badge'
import { APPOINTMENT_STATUS } from '@/lib/labels'
import type { AppointmentStatus } from '@/types'

export function StatusBadge({ status }: { status: AppointmentStatus }) {
  const s = APPOINTMENT_STATUS[status]
  return (
    <Badge tone={s.tone} dot>
      {s.label}
    </Badge>
  )
}
