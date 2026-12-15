
# A2UI, AG-UI and CopilotKit in our chat: executive summary

_November 23, 2026. AG-UI section added December 15, 2026. Detail: `designs/a2ui/a2ui-in-chat.html`._

## Recommendation

Support A2UI in our own chat library, behind a feature gate. Don't adopt CopilotKit as the chat layer now. Treat AG-UI as the likely fallback transport, and revisit CopilotKit if the backend moves to AG-UI.

## A2UI and AG-UI in one minute

These two names get mixed up because they sound alike and often appear together. They do different jobs.

- **A2UI says what to draw.** It is a format: JSON that describes a form, a card or a table.
- **AG-UI says how the agent and the app talk while it works.** It is a live stream of events: text arriving, a tool starting, state changing, the run ending.

A2UI is something an agent says. AG-UI is the conversation it is said in. You can use either one without the other, and we already do something like AG-UI today without the name (see the mapping below).

| | A2UI | AG-UI |
|---|---|---|
| **Question it answers** | What should the UI look like? | How do the agent and the app stay in sync during a run? |
| **What it is** | A declarative UI description (components, data model, actions) | An event protocol: a stream of typed events, plus the request that starts a run |
| **Layer** | Content: the payload | Transport and event vocabulary: the pipe and its grammar |
| **Created by** | Google. v1.0 announced Nov 11, 2026. | The CopilotKit team, with early partners LangChain and CrewAI. Open source, MIT. Its docs still mark parts as draft and say deprecated events go in 1.0.0, so it is **pre-1.0**. |
| **Carries** | Components, data model, user actions | Text, tool calls, state, reasoning, activity, sub-agents, run lifecycle. It can also carry A2UI. |
| **Runs on** | Anything: A2A, MCP, AG-UI, WebSockets (ours) | HTTP with SSE, or a compact binary format. The protocol itself is transport agnostic. |
| **Agent sends code?** | No. Only components we list. | No. Only events. |
| **Needs the other?** | No | No |
| **In our chat today** | Planned: one new `ui` event | Not used. Our own socket protocol plays this role. |

### Where each protocol sits

There are four names in this space, and each covers a different connection.

| Protocol | Connects | Origin | Plain description |
|---|---|---|---|
| **MCP** | Agent ↔ tools and data | Anthropic | How an agent reaches a database or an API. |
| **A2A** | Agent ↔ agent | Google | How one agent hands work to another. |
| **AG-UI** | Agent ↔ the person's app | CopilotKit | How the agent's work streams into a screen. |
| **A2UI** | A UI format, inside any of the above | Google | What the agent wants drawn. Declarative JSON. |

One neighbour to know: **MCP Apps** (also called MCP-UI) is a different way to let an agent show UI. A server sends ready-made HTML and the chat shows it in a sandboxed iframe. A2UI sends a description and the chat draws it with its own components. We chose the second because it keeps surfaces looking like the rest of the chat.

### What AG-UI actually sends

A run is one request and a stream of events back. The app posts a `RunAgentInput` (thread and run ids, messages, tools, context, state, and extra props the app forwards) and reads events until the run ends. Every run starts with `RUN_STARTED` and ends with exactly one of `RUN_FINISHED` or `RUN_ERROR`.

| Group | Events | What they do |
|---|---|---|
| **Lifecycle** | `RUN_STARTED`, `RUN_FINISHED`, `RUN_ERROR`, `STEP_STARTED`, `STEP_FINISHED` | Open and close the run. Steps are optional named stages. |
| **Text** | `TEXT_MESSAGE_START`, `_CONTENT`, `_END` (and `_CHUNK` as shorthand) | Stream an answer piece by piece, keyed by a message id. |
| **Tool calls** | `TOOL_CALL_START`, `_ARGS`, `_END`, `_RESULT` (and `_CHUNK`) | Stream a tool call and its arguments, then the result. |
| **State** | `STATE_SNAPSHOT`, `STATE_DELTA`, `MESSAGES_SNAPSHOT` | Keep a shared state object in step with the app. |
| **Reasoning** | `REASONING_START`, `REASONING_MESSAGE_*`, `REASONING_END` | Stream visible reasoning. Replaces the older `THINKING_*` events. |
| **Activity** | `ACTIVITY_SNAPSHOT`, `ACTIVITY_DELTA` | In-progress updates that sit between messages, like a plan or a search. |
| **Sub-agents** | `SUBAGENT_STARTED`, `_FINISHED`, `_ERROR` | Show a child agent working inside the run. |
| **Escape hatches** | `RAW`, `CUSTOM` | Pass through another system's event, or an app-specific one. |

A typical run looks like this:

```
RUN_STARTED           threadId, runId
TEXT_MESSAGE_START    m1, assistant
TEXT_MESSAGE_CONTENT  "Let me check."
TEXT_MESSAGE_END      m1
TOOL_CALL_START       t1, lookup_transactions
TOOL_CALL_ARGS        {"card":"…"}
TOOL_CALL_END         t1
TOOL_CALL_RESULT      t1, <output>
STATE_DELTA           [{ "op": "replace", "path": "/status", "value": "answering" }]
TEXT_MESSAGE_START … CONTENT … END
RUN_FINISHED
```

State uses two events on purpose. A **snapshot** sends the whole object: at the start, after a reconnect, or to reset. A **delta** sends only what changed, as a standard JSON Patch (RFC 6902), so frequent small updates stay cheap. The usual pattern is one snapshot, many deltas, and a fresh snapshot if the client falls out of step.

### How our socket protocol lines up

Our WebSocket protocol is a small cousin of AG-UI. It already streams typed events for one response. That is why the recommendation says AG-UI is a cheap fallback: most of what we send has a direct equivalent.

| Our event (`WSEventType`) | AG-UI equivalent | Notes |
|---|---|---|
| `token` | `TEXT_MESSAGE_CONTENT` | We have no start and end pair. The stream id plays the message id. |
| `summary` | `TEXT_MESSAGE_END`, plus our own extras | Sources, highlights, follow-ups, model and token counts have no AG-UI event. They would go in `CUSTOM`. |
| `thinking`, `thought` | `REASONING_MESSAGE_CONTENT`, `REASONING_END` | Close match. |
| `tool` (`started`, `completed`, `failed`) | `TOOL_CALL_START`, `_ARGS`, `_END`, `_RESULT` | AG-UI splits one of our events into four and streams the arguments. It has no separate "failed" status. A failure arrives as a result or as `RUN_ERROR`. |
| `ui` (planned) | An A2UI message carried by AG-UI | See the open question below. |
| `error` (`recoverable` or not) | `RUN_ERROR` | `RUN_ERROR` ends the run. Our recoverable faults, which keep the stream alive, have no direct match. |
| (nothing yet) | `RUN_STARTED`, `RUN_FINISHED` | We mark the end with `summary`. |
| (nothing yet) | `STATE_*`, `ACTIVITY_*`, `SUBAGENT_*` | Features we do not have yet. |

### What this means for us

- **A2UI does not force AG-UI on us.** We can ship A2UI on our own socket and keep it.
- **AG-UI is where the ecosystem is heading.** Google ADK, LangGraph, CrewAI, Microsoft Agent Framework, AWS Strands, Mastra and Pydantic AI have integrations, per the AG-UI docs. If our backend adopts one of them, the backend will probably already speak AG-UI.
- **Moving to it later is an adapter, not a rewrite.** The mapping above is mostly one-to-one. The message list in our chat stays the same.
- **Cost of leaning on it now:** it is pre-1.0, it has two documents that disagree on size (the architecture page says 16 event types, the events page lists about 31), and some features are marked draft (interrupts, meta events, extended lifecycle events).
- **Not verified:** which AG-UI event carries an A2UI message. The docs say AG-UI supports A2UI natively. The exact event, and whether it uses `ACTIVITY_SNAPSHOT`, a tool result or `CUSTOM`, should be settled in the spike.

## A2UI

- **What it is.** Google's open protocol for agents to send UI (forms, confirmations, summary cards) as JSON. The chat draws it with our own components. Agents send no code and can only use components we list.
- **Status.** Version 1.0 was announced Nov 11, 2026. Official renderers exist for web, Flutter, Swift and Android.
- **Fit.** Good. It rides our existing stream as one new event. We add a store for agent-drawn UI ("surfaces"), a renderer in `ChatMessage`, and a catalog that maps A2UI components onto primitives we already have. Only Video, AudioPlayer and a time picker are missing. Button presses go back to the agent as a new turn.

## Main risk: versions

The chat doesn't import the backend's package, but both sides must follow the same spec. Every message says `"1.0"`, yet 1.0 has had breaking changes since release, and the spec has no rule for a mismatch. On Nov 11 four component keys were renamed. The Python agent SDK sent the new keys from Nov 17, but the web renderer only caught up on Nov 23.

AG-UI has the same exposure and more of it: it is pre-1.0, so event names and fields can still move. Whatever we adopt goes behind one adapter file.

Mitigations:
- Pin exact versions on both sides and upgrade them together.
- Run contract tests on example turns the backend's SDK writes.
- Read the wire in one adapter file.
- Version our own catalog.
- Show validation failures as visible faults.

## CopilotKit

- **Could we?** Technically, yes. It is MIT-licensed, renders A2UI 1.0 with custom components, and has headless hooks, so our UI could stay ours.
- **Why not now:**
  - **It replaces our backend contract.** The browser talks to CopilotKit's Node runtime, and agents must speak AG-UI. Our backend speaks our own WebSocket protocol.
  - **It churns.** There were nine releases in November, two with breaking changes, and its generative UI API is marked Experimental.
  - **It is heavy.** `@copilotkit/react-core` is 11 MB unpacked and pulls in Recharts, KaTeX and Lit.
  - **Some features are paid.** Saved threads, memory and analytics need its paid service.
- **How it relates to AG-UI.** CopilotKit is a toolkit (React hooks, a runtime, UI) built by the same team that made AG-UI. AG-UI is the open protocol underneath and works without CopilotKit. Using AG-UI does not mean using CopilotKit.
- **Worth borrowing.** AG-UI is our best fallback transport for A2UI. CopilotKit's typed catalog declarations are a good model for ours.
- **When to revisit.** If the backend adopts AG-UI, Google ADK or LangGraph, run a one-week spike: headless hooks with our components, then measure bundle size and upgrade effort.

## Next steps

1. **Demo spike.** A form drawn in the chat, with its button press sent back to the mock server.
2. **Versioning agreement with the backend team.** Who owns the SDK version, the shared fixtures, and the upgrade cadence.
3. **Renderer decision.** `@a2ui/web_core`, or our own small processor, decided from the spike.
4. **Ask the backend team which transport they plan to speak.** Our socket, A2A or AG-UI. This decides whether the AG-UI mapping above is needed at all.

## Glossary for new members

- **Agent.** The backend program that reasons, calls tools and answers.
- **Run or turn.** One request and everything the agent streams back until it finishes.
- **Event.** One small typed JSON message in that stream.
- **Surface.** A piece of agent-drawn UI (A2UI) that lives in a chat message.
- **Catalog.** The list of components an agent is allowed to ask for. Ours maps each one to a library primitive.
- **Transport.** The wire the messages travel on: our WebSocket, SSE, A2A and so on.

Sources: [A2UI spec](https://a2ui.org/specification/v1.0-a2ui/), [A2UI releases](https://github.com/a2ui-project/a2ui/releases), [CopilotKit docs](https://docs.copilotkit.ai/), [CopilotKit releases](https://github.com/CopilotKit/CopilotKit/releases), [AG-UI introduction](https://docs.ag-ui.com/introduction), [AG-UI architecture](https://docs.ag-ui.com/concepts/architecture), [AG-UI events](https://docs.ag-ui.com/concepts/events), [AG-UI state](https://docs.ag-ui.com/concepts/state), [AG-UI types](https://docs.ag-ui.com/sdk/js/core/types), [AG-UI generative UI specs](https://docs.ag-ui.com/concepts/generative-ui-specs)
