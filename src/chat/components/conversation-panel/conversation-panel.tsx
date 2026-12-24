import { useState } from 'react'
import { MenuPanelLabel, MenuPanelRow, MenuPanelSearch } from '../../../components/side-menu'
import type { ConversationLink, ConversationPanelLabels, ConversationPanelProps } from './types'

const LABELS: ConversationPanelLabels = {
  search: 'Search chats',
  matches: 'Chats',
  noMatch: 'No chats match.',
  history: 'History',
}

/**
 * A chat app's side panel: find a chat by its title, a row to the history, then
 * the chats in the host's groups. Built from the side menu's own pieces, so it
 * sits in a `SideMenu` panel (`InSideMenu`) or in a column of its own.
 */
export function ConversationPanel({
  className = '',
  sections,
  searchable,
  activeId,
  currentId,
  history,
  fresh,
  labels,
}: ConversationPanelProps) {
  const text = { ...LABELS, ...labels }
  const [query, setQuery] = useState('')
  const needle = query.trim().toLowerCase()
  const all = searchable ?? sections.flatMap((s) => s.items)
  const matching = all.filter((c) => c.title.toLowerCase().includes(needle))
  const row = (c: ConversationLink) => (
    <MenuPanelRow
      key={c.id}
      href={c.href}
      name={c.title}
      sub={c.sub}
      current={c.id === (activeId ?? currentId)}
    />
  )

  return (
    <div className={`flex flex-col gap-0.5 ${className}`}>
      <MenuPanelSearch label={text.search} value={query} onValueChange={setQuery} />
      {needle ? (
        <>
          <MenuPanelLabel>{text.matches}</MenuPanelLabel>
          {matching.length > 0 ? (
            matching.map(row)
          ) : (
            <p className="px-2 py-1.5 text-sm text-ink-soft">{text.noMatch}</p>
          )}
        </>
      ) : (
        <>
          {history && (
            <div className="pt-2">
              <MenuPanelRow
                href={history.href}
                name={text.history}
                sub={history.sub}
                current={history.current}
              />
            </div>
          )}
          {sections.map((section) => (
            <section
              key={section.label}
              aria-label={section.label}
              className="flex flex-col gap-0.5"
            >
              <MenuPanelLabel>{section.label}</MenuPanelLabel>
              {fresh?.section === section.label && (
                <MenuPanelRow name={fresh.title} sub={fresh.sub} current />
              )}
              {section.items.map(row)}
            </section>
          ))}
        </>
      )}
    </div>
  )
}
