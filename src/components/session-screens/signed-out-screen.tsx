import { ButtonLink } from '../../primitives/button'
import { Link } from '../../primitives/link'
import { StatusScreen } from '../status-screen'
import { SessionPage, SignedOutBar } from './session-page'
import type { SignedOutLabels, SignedOutScreenProps } from './types'

const labelsFor = (appName: string): SignedOutLabels => ({
  title: 'You’re signed out',
  message: `You’ve been signed out of ${appName} on this device. Anything you were working on is saved. Sign in again whenever you’re ready.`,
  signInAgain: 'Sign in again',
  switchAccount: 'Use a different account',
  signIn: 'Sign in',
})

/** The session is over. The bar now belongs to a visitor, with a single way back in. */
export function SignedOutScreen({
  appName,
  signInHref,
  switchAccountHref,
  labels,
  className,
}: SignedOutScreenProps) {
  const words = { ...labelsFor(appName), ...labels }

  return (
    <SessionPage
      className={className}
      bar={<SignedOutBar appName={appName} signInHref={signInHref} signInLabel={words.signIn} />}
    >
      <StatusScreen
        stacked
        focusTitle
        announce="status"
        title={words.title}
        actions={
          <>
            <ButtonLink variant="primary" size="lg" href={signInHref}>
              {words.signInAgain}
            </ButtonLink>
            {switchAccountHref && (
              <Link href={switchAccountHref} className="min-h-6 text-sm">
                {words.switchAccount}
              </Link>
            )}
          </>
        }
      >
        {words.message}
      </StatusScreen>
    </SessionPage>
  )
}
