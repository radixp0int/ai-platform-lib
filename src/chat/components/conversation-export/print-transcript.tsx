import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Markdown } from '../markdown'
import { transcriptEntries, type ConversationTranscript } from './transcript'

type PrintProps = {
  transcript: ConversationTranscript
  date: Date
  onClose: () => void
  onError: () => void
}

/** Print a separate document so the app shell, open menus and other chats
 * never enter the print job. Keep the frame laid out for responsive charts. */
export function PrintTranscript({ transcript, date, onClose, onError }: PrintProps) {
  const [frame, setFrame] = useState<HTMLIFrameElement | null>(null)
  const doc = frame?.contentDocument

  useEffect(() => {
    if (!frame || !doc) return
    const target = frame.contentWindow
    if (!target) return onError()
    doc.title = 'Conversation'
    doc.documentElement.className = 'chat-theme-navy light'
    doc.documentElement.lang = document.documentElement.lang || 'en'
    // Copy loaded styles only. An unavailable web font should never prevent printing.
    const sheets = [...document.styleSheets].flatMap(({ ownerNode, disabled }) =>
      !disabled && ownerNode instanceof HTMLElement
        ? [ownerNode.cloneNode(true) as HTMLElement]
        : [],
    )
    const ready = sheets.map((sheet) => {
      if (sheet.tagName !== 'LINK') return
      return new Promise<void>((resolve) => {
        sheet.onload = () => resolve()
        sheet.onerror = () => resolve()
      })
    })
    doc.head.append(...sheets)
    let cancelled = false
    target.addEventListener('afterprint', onClose)
    async function print() {
      try {
        await Promise.all(ready)
        await doc?.fonts.ready
        // Let ResizeObserver measure any charts before opening the native dialog.
        await new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        )
        if (!cancelled) target?.print()
      } catch {
        if (!cancelled) onError()
      }
    }
    void print()
    return () => {
      cancelled = true
      target.removeEventListener('afterprint', onClose)
      sheets.forEach((sheet) => sheet.remove())
    }
  }, [frame, doc, onClose, onError])

  return (
    <>
      <iframe
        title="Print conversation"
        aria-hidden
        tabIndex={-1}
        ref={setFrame}
        className="pointer-events-none fixed top-0 -left-[200vw] h-screen w-[700px] border-0"
      />
      {doc &&
        createPortal(
          <main className="ui-conversation-print bg-white p-5 font-sans text-body text-ink">
            <h1 className="text-page-heading leading-tight font-bold text-ink-strong">
              {transcript.title}
            </h1>
            <p className="mt-2 text-sm text-ink-soft">Exported {date.toLocaleString()}</p>
            {transcriptEntries(transcript.messages).map(({ role, text, note, sources }, i) => (
              <section key={i} className="mt-5 border-t border-line pt-4">
                <h2 className="mb-2 text-section-heading font-bold text-ink-strong">
                  {role === 'user' ? 'You' : 'Assistant'}
                </h2>
                {role === 'user' ? (
                  <p className="whitespace-pre-wrap">{text}</p>
                ) : (
                  <Markdown text={text} chart={{ download: false }} />
                )}
                {note && <p className="italic">{note}</p>}
                {sources.length > 0 && (
                  <div className="mt-3 text-sm text-ink-soft">
                    <h3 className="font-semibold">Sources</h3>
                    {sources.map((source) => (
                      <p key={source}>{source}</p>
                    ))}
                  </div>
                )}
              </section>
            ))}
          </main>,
          doc.body,
        )}
    </>
  )
}
