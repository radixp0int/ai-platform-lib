export type ChatConfiguration = {
  id: string
  name: string
  model: string
  source: string
  temperature: number
  topK: number
  maxTokens: number
  templateIds: string[]
}

export type PromptTemplate = { id: string; name: string; prompt: string }
export type ChatSetup = { configurations: ChatConfiguration[]; templates: PromptTemplate[] }

/** Example choices supplied by the demo host, rather than a live model catalogue. */
export const MODELS = ['GPT-4.1', 'GPT-4.1 mini']
export const KNOWLEDGE_SOURCES = ['All indexed documents', 'Policy documents', 'Vendor contracts']
export const DEFAULT_CHAT_SETUP: ChatSetup = {
  configurations: [
    {
      id: 'research',
      name: 'Research assistant',
      model: 'GPT-4.1',
      source: 'All indexed documents',
      temperature: 0.2,
      topK: 8,
      maxTokens: 4096,
      templateIds: ['grounded'],
    },
    {
      id: 'policy',
      name: 'Policy assistant',
      model: 'GPT-4.1 mini',
      source: 'Policy documents',
      temperature: 0.1,
      topK: 5,
      maxTokens: 2048,
      templateIds: ['grounded', 'concise'],
    },
    {
      id: 'vendor',
      name: 'Vendor review',
      model: 'GPT-4.1',
      source: 'Vendor contracts',
      temperature: 0.2,
      topK: 10,
      maxTokens: 4096,
      templateIds: ['review'],
    },
  ],
  templates: [
    {
      id: 'grounded',
      name: 'Grounded answers',
      prompt:
        'Use {{context}} to answer {{question}}. Cite the sources for factual claims. If the retrieved context does not contain the answer, say so.',
    },
    {
      id: 'concise',
      name: 'Concise policy answers',
      prompt:
        'Answer {{question}} using the policy passages in {{context}}. Give a brief answer, cite the relevant policy, and identify any approval requirements.',
    },
    {
      id: 'review',
      name: 'Contract review',
      prompt:
        'Review {{context}} for {{question}}. Summarize obligations, renewal dates, and material risks. Cite the relevant clauses.',
    },
  ],
}
