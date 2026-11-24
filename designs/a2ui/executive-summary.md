# A2UI and CopilotKit in our chat: executive summary

_November 23, 2026. Detail: `designs/a2ui/a2ui-in-chat.html`._

## Recommendation

Support A2UI in our own chat library, behind a feature gate. Don't adopt CopilotKit as the chat layer now. Revisit it if the backend moves to AG-UI.

## A2UI

- **What it is.** Google's open protocol for agents to send UI (forms, confirmations, summary cards) as JSON. The chat draws it with our own components. Agents send no code and can only use components we list.
- **Status.** Version 1.0 was announced Nov 11, 2026. Official renderers exist for web, Flutter, Swift and Android.
- **Fit.** Good. It rides our existing stream as one new event. We add a store for agent-drawn UI ("surfaces"), a renderer in `ChatMessage`, and a catalog that maps A2UI components onto primitives we already have. Only Video, AudioPlayer and a time picker are missing. Button presses go back to the agent as a new turn.

## Main risk: versions

The chat doesn't import the backend's package, but both sides must follow the same spec. Every message says `"1.0"`, yet 1.0 has had breaking changes since release, and the spec has no rule for a mismatch. On Nov 11 four component keys were renamed. The Python agent SDK sent the new keys from Nov 17, but the web renderer only caught up on Nov 23.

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
- **Worth borrowing.** AG-UI is an open protocol that A2UI travels on, so it is our best fallback transport. CopilotKit's typed catalog declarations are a good model for ours.
- **When to revisit.** If the backend adopts AG-UI, Google ADK or LangGraph, run a one-week spike: headless hooks with our components, then measure bundle size and upgrade effort.

## Next steps

1. **Demo spike.** A form drawn in the chat, with its button press sent back to the mock server.
2. **Versioning agreement with the backend team.** Who owns the SDK version, the shared fixtures, and the upgrade cadence.
3. **Renderer decision.** `@a2ui/web_core`, or our own small processor, decided from the spike.

Sources: [A2UI spec](https://a2ui.org/specification/v1.0-a2ui/), [A2UI releases](https://github.com/a2ui-project/a2ui/releases), [CopilotKit docs](https://docs.copilotkit.ai/), [CopilotKit releases](https://github.com/CopilotKit/CopilotKit/releases), [AG-UI](https://docs.ag-ui.com/)
