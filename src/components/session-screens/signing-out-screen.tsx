import { StatusScreen } from '../status-screen'
import { TopBar } from '../top-bar'
import { SessionPage } from './session-page'
import type { SigningOutLabels, SigningOutScreenProps } from './types'

const LABELS: SigningOutLabels = {
  title: 'Signing you out',
  message:
    'One moment while we close your session on this device. Anything you were working on is saved.',
  progress: 'Signing out',
}

/** The moment between asking to sign out and being signed out. */
export function SigningOutScreen({
  appName,
  homeHref = '/',
  topBar,
  labels,
  className,
}: SigningOutScreenProps) {
  const words = { ...LABELS, ...labels }

  return (
    <SessionPage
      className={className}
      bar={
        // Everything in the bar but the logo is dimmed.
        <div inert className="[&_header>*:not(a)]:opacity-50">
          {topBar ?? (
            <TopBar appName={appName} homeHref={homeHref} leading={null} trailing={null} />
          )}
        </div>
      }
    >
      <StatusScreen focusTitle announce="status" title={words.title} progress={words.progress}>
        {words.message}
      </StatusScreen>
    </SessionPage>
  )
}
