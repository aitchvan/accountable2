import type { ReactNode } from 'react'
import { Button } from './Button'

/** Gray bars that appear only if loading takes long enough to notice. */
export function Loading({ what, rows = 6 }: { what: string; rows?: number }) {
  return (
    <div
      role="status"
      className="panel animate-fade-in grid gap-4 p-5 [animation-delay:150ms] [animation-fill-mode:backwards]"
    >
      <span className="sr-only">Loading {what}</span>
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="bg-page h-5 rounded" style={{ width: `${94 - ((index * 17) % 40)}%` }} />
      ))}
    </div>
  )
}

export function LoadError({ what, onRetry }: { what: string; onRetry: () => void }) {
  return (
    <div role="alert" className="panel p-5">
      <h2>Couldn't load {what}</h2>
      <p className="text-ink-soft mt-1 mb-4">Check that Accountable is still running, then try again.</p>
      <Button onClick={onRetry}>Try again</Button>
    </div>
  )
}

/** What a section is for, and a button to add its first record. */
export function Empty({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="panel px-5 py-14 text-center">
      <h2>{title}</h2>
      <p className="text-ink-soft mx-auto mt-1 mb-5 max-w-md text-balance">{children}</p>
      {action}
    </div>
  )
}
