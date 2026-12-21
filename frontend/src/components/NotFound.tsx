import { Link } from 'react-router'
import { Page } from './Frame'

type NotFoundProps = { what?: string; to?: string; label?: string }

export function NotFound({ what = 'page', to = '/', label = 'Go to the dashboard' }: NotFoundProps) {
  return (
    <Page title="Not found">
      <div className="panel p-5">
        <p className="mb-3">This {what} doesn't exist. It may have been deleted, or the address may be wrong.</p>
        <Link to={to} className="text-info-dark font-semibold hover:underline">
          {label}
        </Link>
      </div>
    </Page>
  )
}
