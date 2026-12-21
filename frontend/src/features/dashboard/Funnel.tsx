import type { FunnelStage } from '../../api/types'
import { STAGE_COLORS } from '../../components/Labels'
import { money, plural, shortMoney } from '../../lib/format'
import { ChartText, Tip } from './ChartText'

const HEIGHT = 190
const TALLEST = 180
/** How much of a step the block takes. The rest slopes down to the next one. */
const BLOCK = 72

/** The value that reached each stage. Drawn by hand, because Recharts has no funnel that runs sideways. */
export function Funnel({ stages }: { stages: FunnelStage[] }) {
  const largest = Math.max(1, ...stages.map((stage) => stage.value_cents))
  const top = (stage: FunnelStage) => HEIGHT - (stage.value_cents / largest) * TALLEST
  return (
    <>
      <div aria-hidden className="grid grid-cols-[repeat(4,1fr)_0.72fr]">
        {stages.map((stage, index) => {
          const next = stages[index + 1]
          const { fill, faint } = STAGE_COLORS[stage.stage]
          return (
            <div key={stage.stage} className="group relative min-w-0">
              <svg
                viewBox={`0 0 ${next ? 100 : BLOCK} ${HEIGHT}`}
                preserveAspectRatio="none"
                className="block w-full"
                style={{ height: HEIGHT }}
              >
                <path d={`M0 ${top(stage)}H${BLOCK}V${HEIGHT}H0z`} fill={fill} />
                {next && <path d={`M${BLOCK} ${top(stage)}L100 ${top(next)}V${HEIGHT}H${BLOCK}z`} fill={faint} />}
              </svg>
              <p className="mt-3 font-semibold">{stage.stage}</p>
              <p className="num">{shortMoney(stage.value_cents)}</p>
              <p className="text-small text-ink-soft">{plural(stage.count, 'deal')}</p>
              <div className="pointer-events-none absolute bottom-[calc(100%-180px)] left-0 z-10 hidden group-hover:block group-last:right-0 group-last:left-auto">
                <Tip title={stage.stage}>
                  {plural(stage.count, 'deal')}, {money(stage.value_cents)}
                </Tip>
              </div>
            </div>
          )
        })}
      </div>
      <ChartText
        caption="Value and number of deals that reached each stage"
        headings={['Stage', 'Value', 'Deals']}
        rows={stages.map((stage) => [stage.stage, money(stage.value_cents), String(stage.count)])}
      />
    </>
  )
}
