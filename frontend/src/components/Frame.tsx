import { LayoutDashboard, Users, createLucideIcon } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { NavLink, Outlet, ScrollRestoration } from 'react-router'
import { SearchBox } from '../features/search/SearchBox'
import { UserMenu } from './UserMenu'
import { followSystem } from '../lib/mode'

// Lucide's icons for these look different from the ones in the design.
const Building = createLucideIcon('building', [
  [
    'path',
    { d: 'M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18M2 22h20M10 6h4M10 10h4M10 14h4M10 22v-4h4v4', key: 'building' },
  ],
])
const Briefcase = createLucideIcon('briefcase', [
  ['rect', { x: '2', y: '7', width: '20', height: '14', rx: '2', key: 'case' }],
  ['path', { d: 'M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2M2 13h20', key: 'handle' }],
])
const Board = createLucideIcon('board', [
  ['rect', { x: '3', y: '3', width: '5', height: '18', rx: '1', key: 'first' }],
  ['rect', { x: '10', y: '3', width: '5', height: '12', rx: '1', key: 'second' }],
  ['rect', { x: '17', y: '3', width: '4', height: '8', rx: '1', key: 'third' }],
])

const SECTIONS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/organizations', label: 'Organizations', icon: Building },
  { to: '/contacts', label: 'Contacts', icon: Users },
  { to: '/deals', label: 'Deals', icon: Briefcase },
  { to: '/pipeline', label: 'Pipeline', icon: Board },
]

export function Frame() {
  useEffect(() => followSystem(), [])
  return (
    <div className="grid min-h-screen grid-cols-[200px_minmax(0,1fr)] grid-rows-[auto_1fr]">
      <a
        href="#content"
        className="bg-surface rounded-control sr-only z-30 px-3 py-2 focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <header className="bg-page sticky top-0 z-20 col-span-2 flex h-14 items-center">
        <p className="w-[200px] flex-none px-6 text-[19px] font-semibold tracking-[-0.02em]">Accountable</p>
        <div className="flex flex-1 items-center justify-between gap-6 px-6">
          <SearchBox />
          <UserMenu />
        </div>
      </header>
      <aside className="bg-surface px-3">
        <div className="sticky top-14 h-[calc(100vh-3.5rem)] py-6">
          <nav aria-label="Sections" className="grid gap-1">
            {SECTIONS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `rounded-control flex items-center gap-[11px] px-3 py-2.5 ${
                    isActive ? 'bg-primary-tint text-ink font-semibold' : 'text-ink-soft hover:bg-page font-medium'
                  }`
                }
              >
                <Icon size={18} strokeWidth={1.8} aria-hidden />
                {label}
              </NavLink>
            ))}
          </nav>
        </div>
      </aside>
      <main id="content" tabIndex={-1} className="min-w-0 outline-none">
        <Outlet />
      </main>
      <ScrollRestoration />
    </div>
  )
}

type PageProps = { title: string; label?: ReactNode; actions?: ReactNode; children: ReactNode; fill?: boolean }

/** A screen's heading and main action. With `fill`, it takes exactly the height the top bar (h-14) leaves. */
export function Page({ title, label, actions, children, fill }: PageProps) {
  useEffect(() => {
    document.title = title === 'Dashboard' ? 'Accountable' : `${title} - Accountable`
  }, [title])
  return (
    <div className={`px-6 pt-[22px] ${fill ? 'flex h-[calc(100vh-3.5rem)] flex-col' : 'pb-8'}`}>
      <header className="mb-4 flex min-h-[38px] items-center justify-between gap-6">
        <div className="flex min-w-0 items-center gap-3">
          <h1 className="min-w-0 break-words">{title}</h1>
          {label}
        </div>
        {actions && <div className="flex flex-none items-center gap-3">{actions}</div>}
      </header>
      {children}
    </div>
  )
}
