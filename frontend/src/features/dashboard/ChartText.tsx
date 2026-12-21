import type { ReactNode } from 'react'

type ChartTextProps = { caption: string; headings: string[]; rows: string[][] }

/** A chart's figures as a table, for screen readers. The chart itself is hidden from them. */
export const ChartText = ({ caption, headings, rows }: ChartTextProps) => (
  // Kept inside a box, because a table ignores the size that hides it.
  <div className="sr-only">
    <table>
      <caption>{caption}</caption>
      <thead>
        <tr>
          {headings.map((heading) => (
            <th key={heading} scope="col">
              {heading}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map(([name, ...figures]) => (
          <tr key={name}>
            <th scope="row">{name}</th>
            {figures.map((figure, index) => (
              <td key={index}>{figure}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
)

export const Tip = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="bg-ink text-ink-inverse rounded-control text-small shadow-raised px-2.5 py-[7px] whitespace-nowrap">
    <p className="font-semibold">{title}</p>
    <p>{children}</p>
  </div>
)
