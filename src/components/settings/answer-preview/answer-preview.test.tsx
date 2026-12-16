import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AnswerPreview } from './answer-preview'

describe('AnswerPreview', () => {
  it('shows every part it is not told to hide', () => {
    render(<AnswerPreview show={{}} />)
    const preview = screen.getByRole('complementary', { name: 'Preview' })
    expect(preview).toHaveTextContent('Thought for 4s')
    expect(preview).toHaveTextContent('sync_log.read')
    expect(preview).toHaveTextContent('[1]')
    expect(screen.getByRole('group', { name: 'Sources' })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Message actions' })).toBeInTheDocument()
    expect(preview).toHaveTextContent('Answered in 6.2s')
    expect(screen.getByRole('list', { name: 'Suggested follow-ups' })).toBeInTheDocument()
  })

  it('hides each part that is switched off, and keeps the answer', () => {
    render(
      <AnswerPreview
        show={{
          reasoning: false,
          tools: false,
          citations: false,
          actions: false,
          turnDetails: false,
          followups: false,
        }}
      />,
    )
    const preview = screen.getByRole('complementary', { name: 'Preview' })
    expect(preview).toHaveTextContent('Its 86 documents still answer questions.')
    expect(preview).not.toHaveTextContent('Thought for 4s')
    expect(preview).not.toHaveTextContent('sync_log.read')
    expect(preview).not.toHaveTextContent('[1]')
    expect(screen.queryByRole('group', { name: 'Sources' })).not.toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'Message actions' })).not.toBeInTheDocument()
    expect(preview).not.toHaveTextContent('Answered in')
    expect(screen.queryByRole('list', { name: 'Suggested follow-ups' })).not.toBeInTheDocument()
  })

  it('takes its own words for the sample answer, and keeps the English for the rest', () => {
    render(
      <AnswerPreview
        show={{}}
        title="Vista previa"
        labels={{
          reasoning: 'Pensó 4 s',
          tool: 'leer_registro',
          answerLead: 'La API de precios falla desde las 04:10',
          answerRest: '. Sus 86 documentos siguen respondiendo.',
          marker: '[a]',
          source: '1 · Registro de sincronización',
          sourcesName: 'Fuentes',
          actionsName: 'Acciones del mensaje',
          copy: 'Copiar',
          regenerate: 'Regenerar',
          goodAnswer: 'Buena respuesta',
          badAnswer: 'Mala respuesta',
          turnDetails: 'Respondió en 6,2 s · 3 pasos',
          followupsName: 'Seguimientos sugeridos',
          followups: ['¿Quién es el responsable?'],
        }}
      />,
    )
    const preview = screen.getByRole('complementary', { name: 'Vista previa' })
    expect(preview).toHaveTextContent('Pensó 4 s')
    expect(preview).toHaveTextContent('leer_registro')
    expect(preview).toHaveTextContent('La API de precios falla desde las 04:10[a]. Sus 86')
    expect(screen.getByRole('group', { name: 'Fuentes' })).toHaveTextContent(
      '1 · Registro de sincronización',
    )
    expect(screen.getByRole('group', { name: 'Acciones del mensaje' })).toHaveTextContent(
      'CopiarRegenerar',
    )
    expect(screen.getByLabelText('Buena respuesta')).toBeInTheDocument()
    expect(screen.getByLabelText('Mala respuesta')).toBeInTheDocument()
    expect(preview).toHaveTextContent('Respondió en 6,2 s · 3 pasos')
    expect(screen.getByRole('list', { name: 'Seguimientos sugeridos' })).toHaveTextContent(
      '¿Quién es el responsable?',
    )
    expect(preview).not.toHaveTextContent('Thought for 4s')
    expect(preview).not.toHaveTextContent('Who owns it?')
  })

  it('changes only the fields it is given', () => {
    render(<AnswerPreview show={{}} labels={{ reasoning: 'Reasoned for 4s', followups: [] }} />)
    const preview = screen.getByRole('complementary', { name: 'Preview' })
    expect(preview).toHaveTextContent('Reasoned for 4s')
    expect(preview).toHaveTextContent('sync_log.read')
    expect(preview).toHaveTextContent('Answered in 6.2s')
    expect(screen.queryByRole('list', { name: 'Suggested follow-ups' })).not.toBeInTheDocument()
  })
})
