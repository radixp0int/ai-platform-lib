# Designs

Saved copies of the design canvases the library is built from. `canvas.json` is
a canvas's index (pages, artboard positions, row titles); each `*.dc.html` is
one artboard. Re-save from the canvas after editing it; these files are copies,
not the source. `assistant-greeting/` is different: two live review boards,
plain HTML that opens in a browser, sharing `avatars.js`.

| Folder               | What it is                                                                       | Built as                                               |
| -------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------ |
| `platform-shell/`    | Chat with its own menu, the wizard, the side-menu reference, and the rejected component revisions | `src/recipes/app-shell` and the components it is made of |
| `agentic-flows/`     | The workflow run canvas: horizontal lanes, the flow console, the node kit        | `src/workflows`                                        |
| `responsive-review/` | The tablet and phone review: supported widths, what gives way, evidence          | Rules every component and recipe follows               |
| `assistant-greeting/` | The Ghost prompt greeting and its compact and error states; the Aristotle avatar options | **Chat / Components / Conversation** (empty state), `Greeting`, `AssistantAvatar` |
| `data-grid/` | Two live screens: the DataGrid (search with quick picks and matches, docked panel at the table's height, selection, export, pagination), and `maxSelections` with every state at its 22rem floor | **Components / DataGrid** |
| `a2ui/`              | A2UI (agent-drawn UI) in a chat turn: a live stream walkthrough, where it plugs into `src/chat`, the catalog mapping, decisions; `executive-summary.md` covers A2UI and CopilotKit | `A2uiSurface`, `engine/a2ui` (spike) |

The same table, with the decisions that came out of each review, is in
Storybook under **Docs / Designs**.
