import { Link } from 'react-router'
import type { StageFigures } from '../../api/types'
import { STAGE_COLORS } from '../../components/Labels'
import { money, plural } from '../../lib/format'

/** The open pipeline as one band, with each stage as wide as its share of the value. */
export const PipelineBand = ({ stages }: { stages: StageFigures[] }) => (
  <section aria-label="Open pipeline by stage" className="flex h-[148px] gap-1">
    {stages.map(({ stage, value_cents, expected_cents, count }) => (
      <Link
        key={stage}
        to="/pipeline"
        // A little is added so that the band still fills its width when there are no open deals.
        style={{ flex: `${value_cents + 1} 1 0` }}
        className={`flex min-w-[150px] flex-col rounded px-3.5 pt-3.5 pb-3 first:rounded-l-2xl last:rounded-r-2xl hover:brightness-97 ${STAGE_COLORS[stage].solid}`}
      >
        <span className="text-[16px] font-semibold">{stage}</span>
        <span className="num mt-0.5 text-[22px] leading-[1.45] font-semibold tracking-[-0.05em]">
          {money(value_cents)}
        </span>
        <span className="text-small">{plural(count, 'deal')}</span>
        <span className="text-small mt-auto">
          <span className="num">{money(expected_cents)}</span> expected
        </span>
      </Link>
    ))}
  </section>
)
