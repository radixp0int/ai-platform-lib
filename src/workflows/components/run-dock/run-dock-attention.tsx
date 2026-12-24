import { Button } from '../../../primitives/button'
import { TriangleAlertIcon, UserIcon } from '../../../primitives/icons'
import type { RunDockAttentionProps } from './types'

const DANGER = { box: 'bg-danger-solid/10 text-danger-fg', Glyph: TriangleAlertIcon }

const ICON = {
  needs: { box: 'bg-notify/12 text-notify', Glyph: UserIcon },
  danger: DANGER,
  error: DANGER,
}

/** The attention sheet on a `RunDock`: what waits on someone, then what went wrong. */
export function RunDockAttention({ className = '', groups }: RunDockAttentionProps) {
  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      {groups
        .filter((group) => group.items.length > 0)
        .map((group) => {
          const { box, Glyph } = ICON[group.tone]
          return (
            <div key={group.title} className="flex flex-col gap-1.5 pb-2 last:pb-0">
              <h3 className="m-0 flex items-center gap-1.5 px-1 pt-1 text-label-sm font-extrabold tracking-[0.08em] text-ink-soft uppercase">
                {group.title}
                <span className="grid h-[18px] min-w-[18px] place-items-center rounded-full bg-tint/8 px-1.5 tracking-normal text-ink-strong">
                  {group.items.length}
                </span>
              </h3>
              <ul aria-label={group.title} className="m-0 flex list-none flex-col gap-1.5 p-0">
                {group.items.map((item) => (
                  <li
                    key={item.id}
                    className="flex gap-2.5 rounded-surface bg-panel-solid p-3 ring-1 ring-line"
                  >
                    <span
                      aria-hidden
                      className={`grid size-7 shrink-0 place-items-center rounded-control ${box}`}
                    >
                      <Glyph width={15} height={15} />
                    </span>
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <h4 className="m-0 truncate text-ui font-extrabold text-ink-strong">
                        {item.title}
                      </h4>
                      {item.meta && <p className="m-0 text-xs text-ink-soft">{item.meta}</p>}
                      {item.note && (
                        <p className="m-0 mt-0.5 text-ui-xs leading-[1.45] text-ink">{item.note}</p>
                      )}
                      {item.actions && item.actions.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {item.actions.map((action) => (
                            <Button
                              key={action.label}
                              size="sm"
                              variant={action.primary ? 'primary' : 'secondary'}
                              onClick={action.onClick}
                            >
                              {action.label}
                            </Button>
                          ))}
                        </div>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
    </div>
  )
}
