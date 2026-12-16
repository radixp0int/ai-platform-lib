import { Button, ButtonLink } from '../../primitives/button'
import { RefreshIcon } from '../../primitives/icons'
import { Link } from '../../primitives/link'
import { StatusScreen } from '../status-screen'
import { SessionPage, SignedOutBar } from './session-page'
import type { SignInErrorLabels, SignInErrorScreenProps } from './types'

const LABELS: SignInErrorLabels = {
  title: 'Sign-in error',
  message:
    'We couldn’t sign you in just now. Try again, or go back and choose another way to sign in.',
  retry: 'Try again',
  back: 'Back to sign in',
  signIn: 'Sign in',
  stuck: 'Still stuck?',
  help: 'Contact your admin',
}

/** The sign-in came back with an error: a card under the signed-out bar. */
export function SignInErrorScreen({
  appName,
  signInHref,
  onRetry,
  details,
  detailsLabels,
  helpHref,
  labels,
  className,
}: SignInErrorScreenProps) {
  const words = { ...LABELS, ...labels }

  return (
    <SessionPage
      className={className}
      bar={<SignedOutBar appName={appName} signInHref={signInHref} signInLabel={words.signIn} />}
    >
      <StatusScreen
        framed
        focusTitle
        announce="alert"
        title={words.title}
        details={details}
        detailsLabels={detailsLabels}
        actions={
          <>
            {onRetry && (
              <Button
                variant="primary"
                size="lg"
                block
                icon={<RefreshIcon width={15} height={15} />}
                onClick={onRetry}
              >
                {words.retry}
              </Button>
            )}
            <ButtonLink
              variant={onRetry ? 'secondary' : 'primary'}
              size="lg"
              block
              href={signInHref}
            >
              {words.back}
            </ButtonLink>
          </>
        }
        footer={
          helpHref && (
            <>
              {words.stuck}{' '}
              <Link href={helpHref} className="underline underline-offset-3">
                {words.help}
              </Link>
            </>
          )
        }
      >
        {words.message}
      </StatusScreen>
    </SessionPage>
  )
}
