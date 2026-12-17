# Designs

Saved copies of the design canvases the library is built from. `canvas.json` is
a canvas's index (pages, artboard positions, row titles); each `*.dc.html` is
one artboard. Re-save from the canvas after editing it; these files are copies,
not the source. `assistant-greeting/` is different: two live review boards,
plain HTML that opens in a browser, sharing `avatars.js`.

The recipes are now built from the **Finals 2.0** pages of a later canvas, which
is not saved here. [`pages/`](pages/README.md) has full-length screenshots of
those designs, taken from Finals 2.8 for every page but the landings.

| Folder                | What it is                                                                                                                                                                                       | Built as                                                                          |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| `pages/`              | Full-length screenshots of the Finals designs (2.0 landing, 2.8 the rest), light and dark, for reading and sharing                                                                                                       | **Recipes**                                                                       |
| `platform-shell/`     | Chat with its own menu, the wizard, the side-menu reference, and the rejected component revisions                                                                                                | An earlier direction; the app shell now follows Finals 2.0                        |
| `agentic-flows/`      | The workflow run canvas: horizontal lanes, the flow console, the node kit                                                                                                                        | `src/workflows` and **Recipes / Workflow run**                                    |
| `responsive-review/`  | The tablet and phone review: supported widths, what gives way, evidence                                                                                                                          | Rules every component and recipe follows                                          |
| `assistant-greeting/` | The Ghost prompt greeting and its compact and error states; the Aristotle avatar options                                                                                                         | **Chat / Components / Conversation** (empty state), `Greeting`, `AssistantAvatar` |
| `data-grid/`          | Two live screens: the DataGrid (search with quick picks and matches, docked panel at the table's height, selection, export, pagination), and `maxSelections` with every state at its 22rem floor | **Components / DataGrid**                                                         |
| `data-table/`         | The table without an expand caret, and the final look of its filters                                                                                                                             | **Components / DataTable** and **DataGrid**                                       |

The same table, with the decisions that came out of each review, is in
Storybook under **Docs / Designs**.
