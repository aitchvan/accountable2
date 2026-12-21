import type { ComponentProps } from 'react'
import { Link } from 'react-router'

const LOOKS = {
  primary: 'bg-primary text-ink-on-bright hover:bg-primary-hover px-3.5 py-[9px]',
  plain: 'bg-page text-ink hover:bg-line px-3.5 py-[9px]',
  card: 'bg-surface text-ink hover:bg-line px-3.5 py-[9px]',
  danger: 'bg-alert-dark text-ink-inverse hover:brightness-90 px-3.5 py-[9px]',
  icon: 'text-ink-soft hover:bg-page hover:text-ink p-1.5',
}
const BASE =
  'rounded-control inline-flex flex-none items-center justify-center gap-2 font-semibold whitespace-nowrap disabled:opacity-60'

type ButtonProps = ComponentProps<'button'> & { look?: keyof typeof LOOKS }

export const Button = ({ look = 'primary', className = '', ...props }: ButtonProps) => (
  <button type="button" className={`${BASE} ${LOOKS[look]} ${className}`} {...props} />
)

export const TextLink = ({ className = '', ...props }: ComponentProps<typeof Link>) => (
  <Link className={`text-info-dark hover:underline ${className}`} {...props} />
)
