// The end of a play function for the stories whose chats come in pages
// (pagedChats.ts): the story is done once its first chats show, so what
// Storybook checks for accessibility is the list and not its placeholders.
import { within } from 'storybook/test'
import { recentChats } from './recentChats'

export async function waitForFirstChats(canvasElement: HTMLElement) {
  // A row's name is its title and then its age; later titles repeat with a number.
  const newest = { name: new RegExp(`^${recentChats[0].title}`) }
  await within(canvasElement).findAllByRole('button', newest, { timeout: 5_000 })
}
