import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Storybook renders directly from source. A host app uses these same plugins
// when it consumes the linked source package.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  optimizeDeps: {
    // Pre-bundled up front. Otherwise Vite discovers each of these the first
    // time a story that imports it is opened, re-optimises, and reloads the
    // whole preview mid-browse. Pre-bundling is server-side only: each story
    // still fetches these lazily, and only when it imports them.
    include: [
      '@xyflow/react',
      'beautiful-mermaid',
      'dompurify',
      'react-markdown',
      'remark-gfm',
      'rehype-raw',
      'react-datepicker',
    ],
  },
})
