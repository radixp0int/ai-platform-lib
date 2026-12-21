// The host emits the worker as a separate asset. This import is for source
// builds only: scripts/package-build.mjs replaces this module in the published
// package, because Vite's dependency optimizer cannot load a `?url` import.
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url&no-inline'

export default workerUrl
