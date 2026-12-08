// Canned assistant turns for the simulated server — cycled in order, with a few
// played on cue by their `match`.
// Inline [n] markers in content refer to the turn's `sources` by id.
import { type CannedTurn } from '../engine/chatEngine'
import { sourceHighlights } from '../engine/highlights'
import { type Source } from '../engine/types'
import { heatmapChartSource, lineChartSource } from './charts'

// Stress-test corpus: many small generated docs to exercise the reference
// rail at scale (x-scroll, auto-scroll-into-view, prev/next across 50).
const stressTopics = [
  'Response Times',
  'Delivery Windows',
  'Ticket Volume',
  'Supplier Ratings',
  'Contract Terms',
  'Stock Levels',
  'Returns Handling',
  'Onboarding Steps',
  'Service Credits',
  'Escalation Paths',
]

function makeStressSources(count: number): Source[] {
  return Array.from({ length: count }, (_, i) => {
    const id = i + 1
    const topic = stressTopics[i % stressTopics.length]
    const flavor = id % 3
    const body =
      flavor === 0
        ? `### Key figures

| Metric | Value | Percentile |
| :--- | ---: | ---: |
| Median | ${(2 + (id % 7) * 0.45).toFixed(2)} h | 50th |
| Upper band | ${(4 + (id % 5) * 0.6).toFixed(2)} h | 90th |
| Floor | ${(0.5 + (id % 3) * 0.25).toFixed(2)} h | 10th |

> Figures in doc ${id} are illustrative sample data for the ${topic.toLowerCase()} series.`
        : flavor === 1
          ? `### Checklist

1. Confirm the ${topic.toLowerCase()} assumptions against the latest report.
2. Flag anything that moved more than **±${(id % 9) + 1}%** quarter over quarter.
3. Record exceptions in the shared tracker with code \`${topic.replace(/\s/g, '-').toUpperCase()}-${id}\`.

- Applies to reports after Q${(id % 4) + 1} 2025
- Review cadence: every ${(id % 3) + 1} month(s)`
          : `### Notes

This working note supports answer marker [${id}]. The ${topic.toLowerCase()} series is summarized as:

\`\`\`json
{ "doc": ${id}, "series": "${topic}", "window": "${(id % 12) + 1}mo", "confidence": ${(0.6 + (id % 4) * 0.1).toFixed(1)} }
\`\`\`

Cross-reference the adjacent docs for the surrounding ${topic.toLowerCase()} context.`
    return {
      id,
      title: `Doc ${id}: ${topic} Working Paper`,
      markdown: `## ${topic} — working paper ${id}\n\nOne of ${count} generated reference documents in the stress-test corpus.\n\n${body}`,
      url: `https://library.example.com/working-papers/doc-${id}.pdf`,
      fileType: 'PDF',
      pageCount: 3 + (id % 10),
      updatedLabel: `Q${(id % 4) + 1} 2026`,
    }
  })
}

export const cannedTurns: CannedTurn[] = [
  {
    match: /50|stress|many ref|lots of ref/i,
    thinking:
      'The user wants to see how the reference UI behaves with a large corpus. I will cite documents scattered across the full range — low, middle, and high numbers — so jumping between distant references gets exercised.',
    content:
      'Here is a synthesis drawn from a **50-document corpus** — the point of this turn is navigation, so the citations jump around on purpose.\n\nThe headline series sits near its five-year median [3], though the delivery data tells a different story [17]. Three things stand out:\n\n1. Spread is widest in the upper band [8], and the pattern repeats across the quarterly cuts [23].\n2. The checklist-style docs [11] and [29] both flag quarter-over-quarter moves that exceed their thresholds — compare them against the summary in [36].\n3. The tail of the corpus is where the caveats live: methodology notes [42], the confidence table [47], and the final reconciliation [50].\n\nJump between [3] and [50] to feel the navigation, or open any middle document like [23] and arrow through its neighbors.',
    sources: makeStressSources(50),
    followups: [
      'Summarize just the tail documents',
      'Which of these docs disagree with each other?',
      'Show me the methodology notes',
    ],
  },
  {
    thinking:
      'The user is asking how to get a handle on a support backlog. I should ground the answer in their stated goal, keep the numbers simple, and end with one concrete next step rather than a wall of options.\nKey factors: weekly volume, the response target, and who is free to take tickets.',
    content:
      'Here is a straightforward way to think about it.\n\nStart with your weekly net — tickets opened minus tickets closed. Whatever that number is, a short daily triage matters more than a big clean-up [3], because consistency beats bursts at this stage [1].\n\nA practical split many teams use:\n\n1. Keep one person on priority tickets all day [1].\n2. Group repeat questions and answer them from one article — volumes vary widely between topics [2], so it pays to compare.\n3. Only after that, give the older queue a fixed hour [5].\n\nMost teams aim to clear a week of backlog in a fortnight [1], though a team with a release due often stretches that further [4].\n\nIf you share your weekly volume and target date, I can turn this into a plan with checkpoints.',
    sources: [
      {
        id: 1,
        title: 'Triage Guidelines for a Growing Backlog',
        markdown: `## How much backlog is too much?

The usual guidance is **under one week of closures**, but the right number depends on ticket mix, team size, and the response target you have promised.

### Targets by situation

| Situation | Suggested ceiling | Rationale |
| :--- | :---: | :--- |
| Large team, steady volume | **3 days** | Cover absorbs an absence |
| Small team, steady volume | **1 week** | No second person to take over |
| Seasonal volume | **2 weeks** | The peak itself is the risk |
| New product | **1 week** | Questions repeat until the docs catch up |

> A backlog is a queue, not a failure. Judge it by whether priority tickets still meet their target.

### What counts as backlog

- Tickets past their first-reply target
- Tickets waiting on your team, not the customer
- Reopened tickets

Tickets waiting on a customer are excluded, which is why the figure is usually **60–75%** of everything open.`,
        // A real file, served from public/docs, so the panel's Original view
        // has something to draw. No pageCount: the file says how long it is.
        url: '/docs/sample.pdf',
        fileType: 'PDF',
        updatedLabel: 'Jan 2026',
      },
      {
        id: 2,
        title: 'Help Desk Tools: 2026 Feature Survey',
        markdown: `## 2026 feature survey

A comparison of widely available help desk tools as of Q2 2026. Plans change often — treat these as a snapshot, not a promise.

| Tool | Auto-triage | Price per seat | Minimum seats | Single sign-on | API calls a day | Notes |
| :--- | :---: | ---: | ---: | :---: | ---: | :--- |
| Meridian Desk | **Yes** | $29 | 3 | Yes | 6,000 | Reporting needs the \`Plus\` plan |
| Bluepeak Support | Yes | $24 | 5 | Yes | Unlimited | Five-seat minimum |
| Harborline Help | No | $18 | 1 | Yes | 6,000 | Fee waived for \`2,500\` tickets a year |
| Foxglove Inbox | **Yes** | $32 | 1 | Yes | 6,000 | Introductory price for 6 months |
| Cornerstone Tickets | No | $15 | 3 | Yes | Unlimited | Slower sync (2–3 hours) |
| Atlas Queue | Yes | $22 | 1 | No* | Unlimited | *Single sign-on on the annual plan |

### Reading the table

- **Introductory prices** (like Foxglove's) are fine for a trial, but compare the *renewal* price before committing.
- Most vendors still count **API calls per day**, even where the plan page says "unlimited seats".
- Check the export format before you sign — moving a ticket history is the costly part.`,
        url: 'https://reviews.example.com/help-desk-tools-2026',
        fileType: 'Web page',
        updatedLabel: 'Apr 2026',
      },
      {
        id: 3,
        title: 'Why Routine Beats Heroics',
        markdown: `## The case for a fixed rhythm

Teams that triage at a set time close more than teams that wait for a quiet afternoon: *defaults dominate decisions*.

### A minimal setup

\`\`\`text
every morning (09:00)
  ├─ 60%  → priority queue   (first reply within target)
  ├─ 25%  → repeat questions (one article, many replies)
  └─ 15%  → oldest tickets   (oldest first)
\`\`\`

1. Put triage **first thing** so it never competes with meetings.
2. Start smaller than feels ambitious — a routine you never skip beats one you keep editing.
3. Add one ticket per person each week; the change is too small to feel.

> Consistency beats optimization: a plain routine you keep for a year outperforms a perfect one you drop in March.`,
        url: '/docs/sample.docx',
        fileType: 'DOCX',
        updatedLabel: 'Nov 2025',
      },
      {
        id: 4,
        title: 'Volume Spikes and Team Cover',
        markdown: `## Cover for uneven volume

Teams with uneven volume face a different problem: the *average* week is fine, but the sequence of weeks is not. Spare cover turns a spiky queue into a steady day.

### The two-queue pattern

- **Incoming** — every new ticket lands here, and one person sorts it.
- **Working** — a fixed number of tickets per person moves across each morning.

The spare cover's job is to keep the working queue steady through busy weeks.

### Sizing the cover

| Variation in weekly volume* | Spare cover |
| :--- | ---: |
| Under 15% (mild swings) | half a person |
| 15–35% (typical) | one person |
| Over 35% (seasonal, launches) | two or more |

*Standard deviation of weekly volume ÷ average weekly volume, over the trailing year.

**Bold move that pays off:** in a quiet week, write the missing articles *first* and only then take on new work.`,
        url: 'https://guides.example.com/volume-spikes.pdf',
        fileType: 'PDF',
        pageCount: 5,
        updatedLabel: 'Feb 2026',
      },
      {
        id: 5,
        title: 'Which Ticket Comes Next',
        markdown: `## Where the next hour goes

A widely used priority order for each spare hour:

1. **Anything breaching its target** — a late priority ticket costs more than any other.
2. **Blocked customers** — anyone who cannot work until you reply.
3. **Repeat questions** — one article closes many tickets.
4. **Reopened tickets** — they rarely close themselves.
5. **Oldest first** — everything else.

### Why repeats sit above reopened tickets

Keep a short list of the week's repeats **even while the queue is long** — without it, the same question arrives again tomorrow, undoing the progress.

> The order is a default, not a law. A contract that promises a faster reply moves that customer to the top.`,
        // The third placeholder in public/docs: a deck, drawn slide by slide.
        url: '/docs/sample.pptx',
        fileType: 'PPTX',
        updatedLabel: 'May 2026',
      },
    ],
    followups: [
      'We close 120 tickets a week — turn this into a plan',
      'Should one person own the priority queue?',
      'Which repeat question should we write up first?',
      'What counts as breaching the target?',
    ],
  },
  {
    thinking:
      'This is a planning request. A good plan needs a measurable target, a timeline, and checkpoints — I should propose defaults the user can adjust instead of asking too many questions up front.',
    content:
      'A plan works best when it has three parts: a target, a cadence, and checkpoints [1].\n\n**Target — define done.** Pick the number or outcome you want and write it down; vague goals quietly expand.\n\n**Cadence — make it routine.** A fixed block of time every week removes the daily decision entirely.\n\n**Checkpoints — review weekly, not hourly.** Once a week, compare where you are against where the plan says you should be, and adjust the cadence rather than the target. A twelve-week schedule makes the drift visible early [2].\n\nWant me to draft this as a week-by-week table you can track against?',
    sources: [
      {
        id: 1,
        title: 'Anatomy of a Rollout Plan',
        markdown: `## Target, cadence, checkpoints

Every durable plan reduces to three commitments:

- **A target** with a number and a date. "Onboard more suppliers" is a wish; "*40 suppliers by June 30*" is a plan.
- **A cadence** that runs without a decision — a standing meeting, a weekly batch, a calendar block.
- **Checkpoints** on a fixed rhythm, where you adjust the *cadence*, never the target.

### Common failure modes

| Failure | Symptom | Fix |
| :--- | :--- | :--- |
| No number | "Doing our best" | Write the target down |
| Manual cadence | Skipped weeks | Put it on the calendar |
| Daily checking | Noise, tinkering | Weekly review only |
| Moving the goalposts | Target shrinks to match reality | Adjust cadence instead |

> A plan you renegotiate daily is not a plan; it is a mood.`,
        fileType: 'Note',
        updatedLabel: 'Jun 2026',
      },
      {
        id: 2,
        title: 'Twelve-Week Onboarding Schedule (Worked Example)',
        markdown: `## Worked example: 40 suppliers in twelve weeks

Assumes **3 suppliers a week** to start, a fourth from week 7, and a target of 3.4 a week.

| Week | Added | Total | Cumulative target | Drift |
| :--- | ---: | ---: | ---: | ---: |
| 1 | 3 | 3 | 3 | 0 |
| 2 | 3 | 6 | 7 | −1 |
| 3 | 3 | 9 | 10 | −1 |
| 4 | 3 | 12 | 13 | −1 |
| 5 | 3 | 15 | 17 | −2 |
| 6 | 3 | 18 | 20 | −2 |
| 7 | 4 | 22 | 23 | −1 |
| 8 | 4 | 26 | 27 | −1 |
| 9 | 4 | 30 | 30 | 0 |
| 10 | 4 | 34 | 33 | +1 |
| 11 | 4 | 38 | 37 | +1 |
| 12 | 4 | 42 | 40 | **+2** |

### How to use the drift column

- Drift **positive and growing**: the cadence is beating the plan — raise the target next cycle, not the pace.
- Drift **negative two weeks running**: raise the cadence by the average weekly shortfall.
- One bad week is noise; two is a trend.`,
      },
    ],
    followups: [
      'Yes, draft the week-by-week table',
      'What should we do if we miss two weeks in a row?',
      'Help me pick a target we can actually hit',
    ],
  },
  {
    thinking:
      'The user wants ideas. Brainstorms are most useful when the options are genuinely different from each other, not five variations of one idea. I will group by effort level so they can pick based on energy, not just appeal.',
    content:
      'Here are a few directions, grouped by how much effort they take.\n\n**Quick wins (this week):** audit your saved replies and retire any unused for 60 days [1]; link the three most asked questions from the contact form.\n\n**Medium lift (this month):** set a response target per queue and turn on alerts; renegotiate one supplier term — delivery windows respond well to a single call [2].\n\n**Bigger swings (this quarter):** merge the inboxes so every request has one home, then route between them automatically.\n\nI can go deeper on any of these — the saved-reply audit is usually the fastest payoff [1].',
    sources: [
      {
        id: 1,
        title: 'The 60-Day Saved-Reply Audit',
        markdown: `## Finding the clutter

A typical team keeps **80 saved replies** and uses 20. The audit takes one afternoon.

### Method

1. Export 90 days of ticket replies (CSV works fine).
2. Count how often each saved reply was used.
3. For each one, ask a single question: *has anyone used this in the last 60 days?*
4. No → retire it today. Unsure → retire it anyway; restoring takes two minutes.

\`\`\`sql
-- if your export lands in a spreadsheet or db, this finds candidates
SELECT reply_name, COUNT(*) AS uses
FROM ticket_replies
WHERE sent_at > CURRENT_DATE - INTERVAL '90 days'
GROUP BY reply_name
HAVING COUNT(*) < 3;
\`\`\`

### Typical findings

- Two replies that answer the same question differently
- Replies that mention a retired feature
- Drafts nobody remembers approving

> The audit's payoff is not just the shorter list — it is the inventory. You cannot maintain what you have not listed.`,
      },
      {
        id: 2,
        title: 'Agreeing Supplier Terms: Scripts That Work',
        markdown: `## One call, real gains

Delivery windows, notice periods and service levels are set by default. A single review call often improves one of them.

### The script skeleton

1. **Open with the ask**: "We're reviewing terms and this one is tighter than we need — what can you do?"
2. **Name your constraint** (have the dates in front of you).
3. **Let silence work.** The first offer is rarely the last.
4. **Take the new terms in writing** — an amended order or an email confirmation.

### What to expect by term

| Term | Typical gain | Best lever | How often |
| :--- | :---: | :--- | :--- |
| Delivery window | 1–2 days | Predictable order sizes | Every 12 months |
| Notice period | 2–4 weeks | Longer commitment | At renewal |
| Service level | One tier | Shared reporting | Every 12 months |
| Minimum order | 10–20% | Fewer, larger orders | As needed |

**Key detail:** agreed changes lapse silently. Put the review date on your calendar the day you accept them.`,
      },
    ],
    followups: [
      'Walk me through the saved-reply audit',
      'Which term is worth raising first?',
      'Draft what I should say on that call',
    ],
  },
  // Kept out of the cycle (it has a `match`) and played on demand: the answer
  // survives a mid-stream drop, so the turn ends up 'recovered' rather than
  // failed. Exercises the one state that is easy to get wrong — a good answer
  // that must not be dressed up as a problem.
  {
    match: /hiccup|recover|drop|flaky|glitch/i,
    thinking:
      'The user wants to see what a turn looks like when the stream stumbles partway through. The answer itself is unremarkable — the point is that nothing about it should look alarming afterwards.',
    content:
      'Here is a normal answer that happens to arrive over an unreliable connection.\n\nThe stream drops partway through this paragraph and picks up again where it left off. Nothing is lost, and nothing is repeated — the reconnect is invisible in the text itself.\n\nWhen it finishes, the only trace of the interruption is the word **recovered** next to the duration under this message. Open it to see where the drop landed on the timeline. There is no badge, no warning tint, and the copy and regenerate controls stay exactly where they were, because from your side nothing actually went wrong.',
    followups: ['What happens when the stream fails completely?', 'Show me a normal turn again'],
    fault: { at: 0.35, message: 'Connection dropped and resumed' },
  },
  // The other half of the pair: the same drop, except it never comes back. The
  // turn keeps what it streamed and the rail frays where the answer stops.
  {
    match: /fail|fatal|dead|completely|break/i,
    thinking:
      'This one is meant to die partway. What matters is what the reader is left with: enough of the answer to see where it got to, and a way to run it again.',
    content:
      'A turn can also stop for good. This sentence is as far as this one gets before the connection goes',
    fault: { at: 0.72, message: 'Connection lost. The model stopped responding.', fatal: true },
  },
  // Played on demand: two charts, each a ```chart fence of JSON — a heatmap,
  // then two lines. Ahead of the diagram turn, so "draw a chart" plays this one.
  {
    match: /chart|graph|heatmap|busiest|plot/i,
    thinking:
      'Two questions hide in this one: when the load arrives, and whether we are keeping up with it. A heatmap of weekday by hour answers the first at a glance; lines of the time to first reply answer the second.',
    content: `Tickets arrive in a weekday-morning wave. Here is the last four weeks, by weekday and two-hour block:

\`\`\`chart
${heatmapChartSource}
\`\`\`

Tuesday from 10:00 to 12:00 is the busiest block of the week, and Monday to Thursday look alike. Friday tails off after lunch, and weekends stay under ten tickets a block, so a weekend rota can be thin.

Replies have kept up with that load. Time to first reply over the same half-year, the median and the slowest tenth, against the four-hour target:

\`\`\`chart
${lineChartSource}
\`\`\`

Both have halved since January, and the steepest drop came in April, when the morning shift started an hour earlier. That is also when the median first came in under target.`,
    followups: [
      'Which team takes the Tuesday morning peak?',
      'What changed in April?',
      'Is it the same for escalations?',
    ],
  },
  // Played on demand: two diagrams streamed as ```mermaid fences, so the
  // drawing-while-arriving path gets exercised — a flowchart that grows node
  // by node, then a sequence diagram.
  {
    match: /diagram|mermaid|flowchart|draw/i,
    thinking:
      'A process question answers best as a picture. I will draw the approval path as a flowchart, then show the same request as the messages that pass between the parties, and keep the prose to what the diagrams cannot say.',
    content: `Here is how a refund gets from a customer's request to their card.

\`\`\`mermaid
flowchart TD
  A[Refund requested] --> B{Over $2,500?}
  B -- No --> C[Automated order check]
  B -- Yes --> D[Second approver signs off]
  D --> C
  C -->|Clear| E[Sent to the payment provider]
  C -->|Flagged| F[Held for a specialist]
  F -->|Released| E
  E --> G[Shown on the customer's statement]
\`\`\`

Most refunds take the short path down the left: under the threshold, clear of the order check, and sent the same business day. The two places a refund can wait are the second approval and a specialist hold — both are people, not systems, which is why they are the ones worth asking about when a refund is late.

The same refund, as the messages that pass between the customer, your team and the provider:

\`\`\`mermaid
sequenceDiagram
  participant Customer
  participant Team as Support team
  participant Pay as Payment provider
  Customer->>Team: Request a refund
  Team->>Team: Order check
  Team->>Pay: Send refund
  Pay-->>Team: Accepted
  Team-->>Customer: Refund confirmed
\`\`\`

Once the provider has accepted it, a refund can no longer be stopped by your team alone — so the order check is the last cheap place to catch a mistake.`,
    followups: [
      'What triggers a specialist hold?',
      'How long does the second approval usually take?',
      'Draw the same flow for an exchange',
    ],
  },
]

// Illustrative metadata for the trace panel. Applied after the fact, like the
// highlights below, so the turn literals above stay about their content.
for (const turn of cannedTurns) {
  turn.model = 'Claude Sonnet 5'
  turn.tokens = Math.round((turn.thinking.length + turn.content.length) / 4)
}

// Highlights are attached after the fact so each spec resolves against that
// turn's own source markdown — offsets index the source doc, not the answer.
function attachSourceHighlights(
  turn: CannedTurn,
  specs: { referenceNumber: number; phrase: string }[],
) {
  turn.highlights = sourceHighlights(turn.sources ?? [], specs)
}

attachSourceHighlights(cannedTurns[0], [
  { referenceNumber: 3, phrase: 'generated reference documents in the stress-test corpus' },
  { referenceNumber: 8, phrase: 'This working note supports answer marker' },
  { referenceNumber: 8, phrase: 'generated reference documents in the stress-test corpus' },
  { referenceNumber: 50, phrase: 'This working note supports answer marker' },
])

// Reference 1 gets two sections to show one source highlighting two passages.
attachSourceHighlights(cannedTurns[1], [
  {
    referenceNumber: 1,
    phrase: 'the right number depends on ticket mix, team size',
  },
  { referenceNumber: 1, phrase: 'A backlog is a queue, not a failure' },
  { referenceNumber: 2, phrase: 'Plans change often' },
  { referenceNumber: 3, phrase: 'Teams that triage at a set time close more' },
  {
    referenceNumber: 4,
    phrase: 'Spare cover turns a spiky queue into a steady day',
  },
  { referenceNumber: 5, phrase: 'even while the queue is long' },
])
