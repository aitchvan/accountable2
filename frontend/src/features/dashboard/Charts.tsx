import { useState } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { MonthFigures } from '../../api/types'
import { longMonthName, money, monthName, plural, shortMoney } from '../../lib/format'
import { ChartText, Tip } from './ChartText'
import { moneyTicks } from './ticks'

const HEIGHT = 270
const AXIS = { fill: 'var(--color-ink-soft)', fontFamily: 'var(--font-mono)', fontSize: 12, letterSpacing: '-0.02em' }
const FIGURE = {
  fill: 'var(--color-ink)',
  fontFamily: 'var(--font-mono)',
  fontSize: 12,
  fontWeight: 600,
  letterSpacing: '-0.02em',
}

const fullMonth = ({ month }: MonthFigures) => `${longMonthName(month)} ${month.slice(0, 4)}`

type HoverProps = {
  active?: boolean
  payload?: readonly { payload?: MonthFigures }[]
  text: (month: MonthFigures) => string
}

function Hover({ active, payload, text }: HoverProps) {
  const month = payload?.[0]?.payload
  return active && month ? <Tip title={fullMonth(month)}>{text(month)}</Tip> : null
}

export function RevenueChart({ months }: { months: MonthFigures[] }) {
  const largest = Math.max(...months.map((month) => month.won_cents))
  const ticks = moneyTicks(largest)
  const best = months.find((month) => month.won_cents === largest)!
  const latest = months.at(-1)!
  const marked = best === latest || largest === 0 ? [latest] : [best, latest]
  return (
    <>
      <div aria-hidden style={{ height: HEIGHT }}>
        <ResponsiveContainer width="100%" height={HEIGHT}>
          <AreaChart data={months} margin={{ top: 26, right: 18, bottom: 0, left: 0 }} accessibilityLayer={false}>
            <CartesianGrid vertical={false} stroke="var(--color-line)" />
            <XAxis
              dataKey="month"
              tickFormatter={monthName}
              tick={AXIS}
              interval={0}
              tickLine={false}
              axisLine={false}
              padding={{ left: 16, right: 16 }}
              height={26}
              tickMargin={6}
            />
            <YAxis
              ticks={ticks}
              domain={[0, ticks.at(-1) || 1]}
              tickFormatter={shortMoney}
              tick={AXIS}
              tickLine={false}
              axisLine={false}
              width={46}
            />
            <Tooltip
              cursor={{ stroke: 'var(--color-outline)' }}
              isAnimationActive={false}
              content={({ active, payload }) => (
                <Hover active={active} payload={payload} text={(month) => `${money(month.won_cents)} won`} />
              )}
            />
            <Area
              dataKey="won_cents"
              type="linear"
              stroke="var(--color-primary-dark)"
              strokeWidth={2.5}
              strokeLinejoin="round"
              fill="var(--color-primary-tint)"
              fillOpacity={1}
              isAnimationActive={false}
              dot={false}
              activeDot={{ r: 5, fill: 'var(--color-primary-dark)', stroke: 'var(--color-surface)', strokeWidth: 2 }}
            />
            {marked.map((month) => (
              <ReferenceDot
                key={month.month}
                x={month.month}
                y={month.won_cents}
                r={5}
                fill="var(--color-primary-dark)"
                stroke="var(--color-surface)"
                strokeWidth={2}
                label={{
                  value: shortMoney(month.won_cents),
                  position: 'top',
                  offset: 8,
                  // The last figure sits a little to the right, clear of the line.
                  dx: month === latest ? 16 : 0,
                  ...FIGURE,
                  stroke: 'var(--color-surface)',
                  strokeWidth: 5,
                  paintOrder: 'stroke',
                }}
              />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <ChartText
        caption="Revenue won by month"
        headings={['Month', 'Revenue won']}
        rows={months.map((month) => [fullMonth(month), money(month.won_cents)])}
      />
    </>
  )
}

export function DealsWonChart({ months }: { months: MonthFigures[] }) {
  const [width, setWidth] = useState(0)
  // Each bar needs about 30 pixels before there's room for more than the month's first letter.
  const hasRoom = width / months.length >= 30
  return (
    <>
      <div aria-hidden style={{ height: HEIGHT }}>
        <ResponsiveContainer width="100%" height={HEIGHT} onResize={setWidth}>
          <BarChart
            data={months}
            margin={{ top: 24, right: 0, bottom: 0, left: 0 }}
            barCategoryGap={3}
            accessibilityLayer={false}
          >
            <XAxis
              dataKey="month"
              tickFormatter={(month: string) => (hasRoom ? monthName(month) : monthName(month)[0]!)}
              tick={AXIS}
              interval={0}
              tickLine={false}
              axisLine={false}
              height={26}
              tickMargin={6}
            />
            <YAxis hide domain={[0, (largest: number) => Math.max(1, largest)]} />
            <Tooltip
              cursor={{ fill: 'var(--color-page)' }}
              isAnimationActive={false}
              content={({ active, payload }) => (
                <Hover active={active} payload={payload} text={(month) => `${plural(month.won_count, 'deal')} won`} />
              )}
            />
            <Bar
              dataKey="won_count"
              fill="var(--color-primary)"
              radius={[4, 4, 0, 0]}
              maxBarSize={26}
              // Without a height, however small, a month with no wins would lose its 0.
              minPointSize={0.01}
              isAnimationActive={false}
            >
              <LabelList dataKey="won_count" position="top" offset={7} {...FIGURE} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <ChartText
        caption="Deals won by month"
        headings={['Month', 'Deals won']}
        rows={months.map((month) => [fullMonth(month), String(month.won_count)])}
      />
    </>
  )
}
