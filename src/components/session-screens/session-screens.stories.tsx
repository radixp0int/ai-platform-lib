import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import { SearchIcon } from '../../primitives/icons'
import { TopBar, TopBarButton } from '../top-bar'
import { SignInErrorScreen } from './sign-in-error-screen'
import { SignedOutScreen } from './signed-out-screen'
import { SigningOutScreen } from './signing-out-screen'

const meta = {
  title: 'Components/SessionScreens',
  component: SignedOutScreen,
  tags: ['autodocs'],
  args: { appName: 'Acme', signInHref: '#sign-in' },
  parameters: {
    layout: 'fullscreen',
    docs: {
      story: { inline: false, iframeHeight: 640 },
      description: {
        component:
          'The three whole pages around a session: `SigningOutScreen`, `SignedOutScreen` and `SignInErrorScreen`. Each keeps a top bar and moves focus to its title. For a part of the app that failed to load, use `LoadError` with `size="page"`.',
      },
    },
  },
} satisfies Meta<typeof SignedOutScreen>
export default meta
type Story = StoryObj<typeof meta>

export const SignInError: Story = {
  render: () => (
    <SignInErrorScreen
      appName="Acme"
      signInHref="#sign-in"
      helpHref="#help"
      onRetry={fn()}
      details={
        'AuthError: Identity provider didn’t respond (504)\nRequest req_3c91ab · 7 Dec, 22:41'
      }
    />
  ),
}

export const SignedOut: Story = { args: { switchAccountHref: '#switch' } }

/** The app’s own bar stays, inert and dimmed. */
export const SigningOut: Story = {
  render: () => (
    <SigningOutScreen
      appName="Acme"
      topBar={
        <TopBar
          appName="Acme"
          homeHref="#home"
          leading={null}
          trailing={
            <TopBarButton aria-label="Search">
              <SearchIcon width={18} height={18} />
            </TopBarButton>
          }
        >
          <span className="text-ui font-bold">Alderfinch Group</span>
        </TopBar>
      }
    />
  ),
}

export const SignInErrorDark: Story = { ...SignInError, globals: { mode: 'dark' } }
export const SignedOutDark: Story = { ...SignedOut, globals: { mode: 'dark' } }
export const SigningOutDark: Story = { ...SigningOut, globals: { mode: 'dark' } }
