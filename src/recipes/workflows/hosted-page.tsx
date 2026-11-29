import { useMemo, type ComponentType } from 'react'
import type { SpacePageProps } from '../app-shell'
import { usePlatform } from '../app-shell/platform-context'
import { linksFor, type WorkflowLinks } from './links'

/**
 * For stories: a workflows page inside the shell with props a URL can't give
 * it, such as another run, rows already open, or a loading state. Returns what
 * to pass as the shell's `renderSpace`, taking over the paths `onPath` accepts.
 */
export function hostedPage<Props extends { links?: WorkflowLinks }>(
  Page: ComponentType<Props>,
  onPath: (path: string) => boolean,
) {
  function Hosted({ page }: { page: Props }) {
    const { base, go } = usePlatform()
    const links = useMemo(() => linksFor(base, go), [base, go])
    const props: Props = { links, ...page }
    return <Page {...props} />
  }
  return (page: Props) =>
    ({ space, path }: SpacePageProps) =>
      space === 'workflows' && onPath(path) ? <Hosted page={page} /> : undefined
}
