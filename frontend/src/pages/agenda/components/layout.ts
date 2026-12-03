import type { Appointment } from '@/types'

export interface Placed {
  appt: Appointment
  lane: number
  lanes: number
}

/** Distribui consultas que se sobrepõem em faixas lado a lado, como num calendário. */
export function placeInLanes(items: Appointment[]): Placed[] {
  const sorted = [...items].sort((a, b) => a.starts_at.localeCompare(b.starts_at) || a.ends_at.localeCompare(b.ends_at))
  const out: Placed[] = []
  let cluster: Placed[] = []
  let laneEnds: number[] = []
  let clusterEnd = 0
  const flush = () => {
    for (const p of cluster) p.lanes = laneEnds.length
    out.push(...cluster)
    cluster = []
    laneEnds = []
  }
  for (const appt of sorted) {
    const start = new Date(appt.starts_at).getTime()
    const end = Math.max(new Date(appt.ends_at).getTime(), start + 15 * 60_000)
    if (cluster.length && start >= clusterEnd) flush()
    let lane = laneEnds.findIndex((t) => t <= start)
    if (lane === -1) lane = laneEnds.length
    laneEnds[lane] = end
    clusterEnd = Math.max(clusterEnd, end)
    cluster.push({ appt, lane, lanes: 1 })
  }
  flush()
  return out
}
