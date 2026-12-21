import { websiteLink } from '../../lib/input'

/** A link that only ever opens an ordinary web address. */
export function Website({ address }: { address: string | null }) {
  if (!address) return null
  const link = websiteLink(address)
  const text = address.replace(/^https?:\/\//i, '').replace(/\/$/, '')
  if (!link) return <>{text}</>
  return (
    <a href={link} target="_blank" rel="noreferrer" className="text-info-dark hover:underline">
      {text}
    </a>
  )
}
