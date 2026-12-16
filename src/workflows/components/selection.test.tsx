import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import {
  SelectStageProvider,
  SelectStepProvider,
  ToggleFoldProvider,
  useSelectStage,
  useSelectStep,
  useToggleFold,
} from './selection'

function Buttons() {
  const step = useSelectStep()
  const stage = useSelectStage()
  const fold = useToggleFold()
  return (
    <>
      <button onClick={() => step('s1')}>step</button>
      <button onClick={() => stage('g1')}>stage</button>
      <button onClick={() => fold('g1')}>fold</button>
    </>
  )
}

describe('selection contexts', () => {
  it('reach a node without the page passing props', () => {
    const [onStep, onStage, onFold] = [vi.fn(), vi.fn(), vi.fn()]
    render(
      <SelectStepProvider value={onStep}>
        <SelectStageProvider value={onStage}>
          <ToggleFoldProvider value={onFold}>
            <Buttons />
          </ToggleFoldProvider>
        </SelectStageProvider>
      </SelectStepProvider>,
    )
    for (const name of ['step', 'stage', 'fold']) fireEvent.click(screen.getByText(name))
    expect(onStep).toHaveBeenCalledWith('s1')
    expect(onStage).toHaveBeenCalledWith('g1')
    expect(onFold).toHaveBeenCalledWith('g1')
  })

  it('does nothing, and does not throw, outside a provider', () => {
    render(<Buttons />)
    for (const name of ['step', 'stage', 'fold']) {
      expect(() => fireEvent.click(screen.getByText(name))).not.toThrow()
    }
  })
})
