import type { ReactNode } from 'react'
import type { ErrorDetailsLabels } from '../status-screen'

export type SignInErrorLabels = {
  /** Default "Sign-in error". */
  title: string
  message: string
  /** Default "Try again". */
  retry: string
  /** Default "Back to sign in". */
  back: string
  /** The bar's button. Default "Sign in". */
  signIn: string
  /** Default "Still stuck?". */
  stuck: string
  /** Default "Contact your admin". */
  help: string
}

export type SignedOutLabels = {
  /** Default "You’re signed out". */
  title: string
  message: string
  /** Default "Sign in again". */
  signInAgain: string
  /** Default "Use a different account". */
  switchAccount: string
  /** The bar's button. Default "Sign in". */
  signIn: string
}

export type SigningOutLabels = {
  /** Default "Signing you out". */
  title: string
  message: string
  /** Names the progress line. Default "Signing out". */
  progress: string
}

export type SignInErrorScreenProps = {
  /** The product's name, in the top bar. */
  appName: string
  /** Where "Back to sign in" and the bar's "Sign in" go. */
  signInHref: string
  /** Try the same way of signing in again. Without it, only the way back is offered. */
  onRetry?: () => void
  /** The raw error, folded away with a button that copies it. */
  details?: string
  /** Wording of the raw-error disclosure. */
  detailsLabels?: Partial<ErrorDetailsLabels>
  /** Who to ask. Without it, the line under the card is left out. */
  helpHref?: string
  /** Wording; any field left out keeps the English. */
  labels?: Partial<SignInErrorLabels>
  className?: string
}

export type SignedOutScreenProps = {
  /** The product's name, in the top bar. */
  appName: string
  /** Where signing in again goes. */
  signInHref: string
  /** Offers "Use a different account". */
  switchAccountHref?: string
  /** Wording; any field left out keeps the English. */
  labels?: Partial<SignedOutLabels>
  className?: string
}

export type SigningOutScreenProps = {
  /** The product's name, in the top bar. */
  appName: string
  /** Where the logo of the plain bar goes. Default "/". */
  homeHref?: string
  /**
   * The app's own `TopBar`, kept on screen but inert and dimmed, so nothing in it can be used mid
   * sign-out. Without it the bar is the logo and the name.
   */
  topBar?: ReactNode
  /** Wording; any field left out keeps the English. */
  labels?: Partial<SigningOutLabels>
  className?: string
}
