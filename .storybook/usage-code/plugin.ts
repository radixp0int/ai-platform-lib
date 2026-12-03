// Puts each component story's usage code (generate.ts) behind "Show code" and
// in the Code panel. It appends a few lines to the story file Storybook loads;
// nothing is written to disk.
import { format } from 'oxfmt'
import type { Plugin } from 'vite'
import { createGenerator, isComponentStory, type Generator } from './generate.ts'

/** The snippet laid out the way the library's own source is, a little narrower. */
export async function tidy(code: string): Promise<string> {
  const result = await format('example.tsx', code, {
    singleQuote: true,
    semi: false,
    trailingComma: 'all',
    printWidth: 90,
  })
  if (result.errors.length) throw new Error(result.errors.map((e) => e.message).join('\n'))
  return result.code
}

export function usageCode(root: string): Plugin {
  let generator: Generator | undefined
  return {
    name: 'usage-code',
    watchChange(id) {
      if (/\.tsx?$/.test(id)) generator?.invalidate()
    },
    transform: {
      // Only story files reach the handler.
      filter: { id: /\.stories\.tsx/ },
      async handler(source, id) {
        const file = id.split('?')[0]
        if (!isComponentStory(file)) return
        generator ??= createGenerator(root)
        const { stories, problems } = generator.generate(file)
        for (const problem of problems) this.warn(`${file}: ${problem}`)
        const lines = await Promise.all(
          Object.entries(stories).map(async ([story, usage]) => {
            if (usage.kind === 'code') {
              const code = JSON.stringify(await tidy(usage.code))
              return `__usage(${story}, { code: ${code}, language: 'tsx' })`
            }
            // Storybook writes the element and keeps it in step with Controls.
            const imports = JSON.stringify(await tidy(usage.imports))
            return `__usage(${story}, { language: 'tsx', transform: __withImports(${imports}) })`
          }),
        )
        if (!lines.length) return
        const helper = [
          // Storybook can run the transform over its own result, and writes a
          // spy such as `fn()` as an anonymous-looking named function.
          'function __withImports(imports) {',
          '  return (code) => {',
          "    const element = code.replace(/function \\w*\\(\\)\\s*\\{\\s*\\}/g, '() => {}')",
          "    return element.startsWith(imports) ? element : imports + '\\n' + element",
          '  }',
          '}',
          'function __usage(story, shown) {',
          '  const { docs } = story.parameters ?? {}',
          '  story.parameters = {',
          '    ...story.parameters,',
          '    docs: { ...docs, source: { ...shown, ...docs?.source } },',
          '  }',
          '}',
        ]
        // React's development refresh plugin appends imports directly to this
        // module. End the last statement before that footer is attached.
        return { code: [source, ...helper, ...lines, ''].join('\n'), map: null }
      },
    },
  }
}
