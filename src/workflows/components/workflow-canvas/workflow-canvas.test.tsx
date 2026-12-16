import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import type { ReactFlowProps } from '@xyflow/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { WorkflowCanvas } from './workflow-canvas'
import type { WorkflowCanvasProps } from './types'
import type { RunGraph } from '../../engine'
import { feeds } from '../build'
import { StepNode } from '../step-node'
import type { StepNodeProps } from '../step-node/types'

const flow = vi.hoisted(() => ({
  fitView: vi.fn(),
  zoomIn: vi.fn(),
  zoomOut: vi.fn(),
  zoom: 1,
  initialized: true,
}))
vi.mock('@xyflow/react', async (importOriginal) => {
  const real = await importOriginal<typeof import('@xyflow/react')>()
  return {
    ...real,
    useReactFlow: () => ({
      fitView: flow.fitView,
      getZoom: () => flow.zoom,
      zoomIn: flow.zoomIn,
      zoomOut: flow.zoomOut,
    }),
    useNodesInitialized: () => flow.initialized,
    useViewportStore: (select: (state: { transform: number[] }) => unknown) =>
      select({ transform: [0, 0, flow.zoom] }),
    Handle: () => null,
    Background: () => null,
    ViewportPortal: ({ children }: { children: ReactNode }) => <>{children}</>,
    Panel: ({ children }: { children: ReactNode }) => <div>{children}</div>,
    ReactFlow: ({
      nodes = [],
      edges = [],
      onNodeClick,
      onPaneClick,
      onMove,
      nodesDraggable,
      children,
    }: ReactFlowProps) => (
      <div>
        <span data-testid="dragging">{String(nodesDraggable)}</span>
        <span data-testid="animated">{String(edges.some((edge) => edge.animated))}</span>
        {nodes.map((node) => (
          <button key={node.id} onClick={(event) => onNodeClick?.(event, node)}>
            {node.id}
          </button>
        ))}
        <button onClick={(event) => onPaneClick?.(event)}>Clear selection</button>
        <button onClick={() => onMove?.(null, { x: 0, y: 0, zoom: flow.zoom })}>Move canvas</button>
        {children}
      </div>
    ),
  }
})
function graph(): RunGraph {
  const steps: RunGraph['steps'] = ['a', 'b'].map((id, i) => ({
    id,
    title: `Task ${id}`,
    kind: 'agent',
    stageId: i === 0 ? 'intake' : 'review',
    meta: '',
    detail: { summary: '', rows: [] },
    x: i * 300,
    y: 0,
  }))
  return {
    runId: '42',
    variantId: 'vendor-review',
    title: 'Review',
    header: { primary: 'Review', secondary: '42', tertiary: '' },
    actor: { name: 'Dana', initials: 'DW', role: 'Buyer' },
    steps,
    stepById: new Map(steps.map((s) => [s.id, s])),
    stages: [
      { id: 'intake', name: 'Intake', sub: 'Finished', status: 'done' },
      { id: 'review', name: 'Review', sub: 'Waiting', status: 'current' },
    ],
    edges: [{ from: 'a', to: 'b', state: feeds('b') }],
    lanes: { intake: { x: 0, w: 240 }, review: { x: 240, w: 300 } },
    laneTop: -100,
    laneBottom: 300,
    epoch: 1,
    io: {},
    inputs: {},
  }
}
const props = (): WorkflowCanvasProps => ({
  graph: graph(),
  statuses: { a: 'done', b: 'waiting' },
  selectedId: null,
  selectedStageId: null,
  stageFocusSeq: 0,
  onSelect: vi.fn(),
  onSelectStage: vi.fn(),
})
beforeEach(() => {
  flow.fitView.mockReset().mockResolvedValue(true)
  flow.zoom = 1
  flow.initialized = true
  flow.zoomIn.mockClear()
  flow.zoomOut.mockClear()
})

describe('WorkflowCanvas', () => {
  it('fits once per graph epoch, selects steps, clears selection and exposes zoom controls', async () => {
    const p = props(),
      { rerender } = render(<WorkflowCanvas {...p} />)
    await waitFor(() => expect(flow.fitView).toHaveBeenCalledOnce())
    fireEvent.click(screen.getByRole('button', { name: 'a' }))
    expect(p.onSelect).toHaveBeenCalledWith('a')
    fireEvent.click(screen.getByRole('button', { name: 'Clear selection' }))
    expect(p.onSelect).toHaveBeenLastCalledWith(null)
    rerender(<WorkflowCanvas {...p} statuses={{ a: 'done', b: 'running' }} />)
    expect(flow.fitView).toHaveBeenCalledOnce()
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }))
    expect(flow.zoomIn).toHaveBeenCalledOnce()
    fireEvent.click(screen.getByRole('button', { name: 'Zoom out' }))
    expect(flow.zoomOut).toHaveBeenCalledOnce()
    fireEvent.click(screen.getByRole('button', { name: 'Fit the run on screen' }))
    expect(flow.fitView).toHaveBeenLastCalledWith({ padding: 0.12, duration: 300 })
    rerender(<WorkflowCanvas {...p} graph={{ ...p.graph, epoch: 2 }} />)
    await waitFor(() => expect(flow.fitView).toHaveBeenCalledTimes(3))
  })
  it('retries a failed fit after measurement and frames only deliberate stage selections', async () => {
    const p = props()
    flow.initialized = false
    const { rerender } = render(<WorkflowCanvas {...p} />)
    expect(flow.fitView).not.toHaveBeenCalled()
    flow.initialized = true
    flow.fitView.mockResolvedValueOnce(false)
    rerender(<WorkflowCanvas {...p} />)
    await act(async () => {})
    flow.initialized = false
    rerender(<WorkflowCanvas {...p} />)
    flow.initialized = true
    rerender(<WorkflowCanvas {...p} />)
    await act(async () => {})
    expect(flow.fitView).toHaveBeenCalledTimes(2)
    rerender(<WorkflowCanvas {...p} selectedStageId="review" stageFocusSeq={1} />)
    await waitFor(() =>
      expect(flow.fitView).toHaveBeenLastCalledWith(
        expect.objectContaining({ nodes: [{ id: 'b' }], padding: 0.3 }),
      ),
    )
    rerender(<WorkflowCanvas {...p} selectedStageId={null} stageFocusSeq={2} />)
    expect(flow.fitView).toHaveBeenCalledTimes(3)
    rerender(<WorkflowCanvas {...p} selectedStageId="missing" stageFocusSeq={3} />)
    expect(flow.fitView).toHaveBeenCalledTimes(3)
  })
  it('folds stages, frames folded and unfolded nodes, and disables dragging below the detail tier', async () => {
    const p = props(),
      onToggleFold = vi.fn()
    const { rerender } = render(<WorkflowCanvas {...p} onToggleFold={onToggleFold} />)
    await act(async () => {})
    fireEvent.click(screen.getByRole('button', { name: 'Fold the Intake stage' }))
    expect(onToggleFold).toHaveBeenCalledWith('intake')
    rerender(
      <WorkflowCanvas
        {...p}
        onToggleFold={onToggleFold}
        foldedStageIds={['intake']}
        selectedStageId="intake"
        stageFocusSeq={1}
        foldFocus={{ stageId: 'intake', seq: 1 }}
      />,
    )
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'fold-intake' })).toBeInTheDocument(),
    )
    expect(screen.queryByRole('button', { name: 'a' })).not.toBeInTheDocument()
    expect(flow.fitView).toHaveBeenLastCalledWith(
      expect.objectContaining({ nodes: [{ id: 'fold-intake' }], padding: 0.6 }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'fold-intake' }))
    expect(p.onSelect).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Show the Intake stage' }))
    expect(onToggleFold).toHaveBeenLastCalledWith('intake')
    rerender(<WorkflowCanvas {...p} foldFocus={{ stageId: 'intake', seq: 2 }} />)
    await waitFor(() =>
      expect(flow.fitView).toHaveBeenLastCalledWith(
        expect.objectContaining({ nodes: [{ id: 'a' }], padding: 0.6 }),
      ),
    )
    flow.zoom = 0.4
    fireEvent.click(screen.getByRole('button', { name: 'Move canvas' }))
    expect(screen.getByTestId('dragging')).toHaveTextContent('false')
    expect(screen.getByTestId('animated')).toHaveTextContent('false')
    fireEvent.click(screen.getByRole('button', { name: 'Move canvas' }))
    flow.zoom = 0.8
    fireEvent.click(screen.getByRole('button', { name: 'Move canvas' }))
    expect(screen.getByTestId('dragging')).toHaveTextContent('true')
    rerender(<WorkflowCanvas {...p} foldFocus={{ stageId: 'missing', seq: 3 }} />)
    await act(async () => {})
    rerender(<WorkflowCanvas {...p} foldFocus={{ stageId: null, seq: 4 }} />)
    fireEvent.click(screen.getByRole('button', { name: /Intake.*Finished/ }))
    expect(p.onSelectStage).toHaveBeenCalledWith('intake')
  })
})

describe('StepNode', () => {
  function node(status: StepNodeProps['data']['status']): StepNodeProps {
    return {
      id: 'a',
      type: 'step',
      dragging: false,
      draggable: true,
      selectable: true,
      deletable: false,
      zIndex: 0,
      isConnectable: false,
      positionAbsoluteX: 0,
      positionAbsoluteY: 0,
      data: {
        kind: 'human',
        title: 'Approve request',
        stageId: 'review',
        meta: 'Due today',
        detail: { summary: '', rows: [] },
        status,
        initials: 'DW',
        assignee: 'Dana',
        content: {
          facts: [['Amount', '$500']],
          branches: [
            { when: 'High', to: 'Review', taken: true },
            { when: 'Low', to: 'Finish' },
          ],
          progress: { done: 1, total: 3, label: '1 of 3 complete' },
          tools: ['crm.lookup'],
          note: 'Check the amount',
        },
      },
      selected: true,
    }
  }
  it.each(['waiting', 'failed', 'queued', 'skipped', 'done'] as const)(
    'shows %s status and structured details',
    (status) => {
      render(<StepNode {...node(status)} />)
      expect(screen.getByText('Approve request')).toBeInTheDocument()
      expect(screen.getByText('$500')).toBeInTheDocument()
      expect(screen.getByText('(taken)')).toBeInTheDocument()
      expect(screen.getByText('crm.lookup')).toBeInTheDocument()
      if (status === 'waiting') {
        expect(screen.getByText('Needs approval')).toBeInTheDocument()
        expect(screen.getByText('Dana')).toBeInTheDocument()
      }
    },
  )
  it.each([0.6, 0.3])('reduces detail at %s zoom and preserves status marks', (zoom) => {
    flow.zoom = zoom
    render(<StepNode {...node('waiting')} />)
    expect(screen.queryByText('Check the amount')).not.toBeInTheDocument()
    if (zoom === 0.6) expect(screen.getByText('Approve request')).toBeInTheDocument()
    else expect(screen.queryByText('Approve request')).not.toBeInTheDocument()
  })
  it('allows an empty content block and a waiting step without an assignee', () => {
    const p = node('waiting')
    render(
      <StepNode
        {...p}
        selected={false}
        data={{
          ...p.data,
          mono: true,
          assignee: undefined,
          content: { facts: [], branches: [], tools: [] },
        }}
      />,
    )
    expect(screen.getByText('Needs approval')).toBeInTheDocument()
    expect(screen.queryByText('Dana')).not.toBeInTheDocument()
  })
})
