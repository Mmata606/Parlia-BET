'use client'

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

type SplitDatum = {
  label: string
  hitRate: number
  expected: number
}

export function PublicPerformanceChart({ data }: { data: SplitDatum[] }) {
  if (!data.length) {
    return (
      <div className="rounded-2xl bg-secondary/50 p-8 text-center text-sm text-muted-foreground">
        Settled picks will chart here automatically once matches finish.
      </div>
    )
  }

  return (
    <div className="h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(18,36,27,0.12)" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: '#12241b', fontSize: 12, fontWeight: 700 }}
            axisLine={{ stroke: 'rgba(18,36,27,0.2)' }}
            tickLine={false}
          />
          <YAxis
            domain={[0, 100]}
            tickFormatter={(v) => `${v}%`}
            tick={{ fill: '#58695e', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            formatter={(val) => [`${Number(val).toFixed(1)}%`, '']}
            contentStyle={{
              background: '#12241b',
              border: 'none',
              borderRadius: '12px',
              color: '#f3f5eb',
              fontSize: '12px',
            }}
          />
          <Legend wrapperStyle={{ fontSize: '12px' }} />
          <Bar dataKey="hitRate" name="Actual hit rate %" fill="#12241b" radius={[8, 8, 0, 0]} />
          <Bar dataKey="expected" name="Expected %" fill="#c9f24f" stroke="#12241b" strokeWidth={1} radius={[8, 8, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
