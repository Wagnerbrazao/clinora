import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { brl } from '@/lib/format'
import type { FinanceSummary } from '@/types'

const compactBRL = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 })

export function DailyChart({ data }: { data: FinanceSummary['daily'] }) {
  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} barGap={2} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#eef1f5" />
          <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} interval={2} />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={56}
            tick={{ fontSize: 11, fill: '#94a3b8' }}
            allowDecimals={false}
            tickFormatter={(v: number) => compactBRL.format(v / 100)}
          />
          <Tooltip
            cursor={{ fill: '#f1f5f9' }}
            contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
            labelFormatter={(d) => `Dia ${d}`}
            formatter={(v, name) => [brl(Number(v)), name === 'income' ? 'Entradas' : 'Saídas']}
          />
          <Bar dataKey="income" fill="#0e8c77" radius={[4, 4, 0, 0]} maxBarSize={14} />
          <Bar dataKey="expense" fill="#cbd5e1" radius={[4, 4, 0, 0]} maxBarSize={14} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
