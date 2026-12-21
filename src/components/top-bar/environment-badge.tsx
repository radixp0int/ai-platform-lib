import { StatusDot } from '../../primitives/status-dot'
import type { TopBarEnvironment } from './types'

/**
 * The name is the signal; the dot is only there to tell two of them apart at a
 * glance. The bar is dark in both colour modes, so these hold one value in both:
 * the on-brand tints, not page colours that would flip with the mode.
 */
const MARKS: Record<Exclude<TopBarEnvironment, 'prod'>, { name: string; dot: string }> = {
  local: { name: 'Local', dot: 'bg-white/55' },
  rnd: { name: 'RND', dot: 'bg-brand-300' },
  uat: { name: 'UAT', dot: 'bg-on-brand-attention' },
  qa: { name: 'QA', dot: 'bg-on-brand-success' },
}

/**
 * Which environment this is, drawn quietly beside the logo: a hairline outline,
 * small capitals and a dot. Nothing for `prod`, so the one place nobody should
 * mistake for a test is the one that looks the way it always has.
 */
export function EnvironmentBadge({ environment }: { environment: TopBarEnvironment }) {
  if (environment === 'prod') return null
  const { name, dot } = MARKS[environment]
  return (
    <span
      data-environment={environment}
      title={`${name} environment`}
      className="ml-1 inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full border border-white/20 px-2 text-label font-semibold tracking-wider text-brand-100 uppercase select-none"
    >
      <StatusDot size={6} className={dot} />
      <span className="sr-only">Environment: </span>
      {name}
    </span>
  )
}
