// Selecting things from inside a custom node.
//
// React Flow renders node components itself, so the page cannot hand them props.
// Context reaches them without putting a callback in node data, where it would
// invalidate the node memo every time the graph is rebuilt.
import { createContext, useContext } from 'react'

const SelectStepContext = createContext<(id: string) => void>(() => {})

/** Sets what picking a step does, for the canvas nodes under it. */
export const SelectStepProvider = SelectStepContext.Provider

/** The step picker set by the nearest `SelectStepProvider`, for canvas nodes. */
export const useSelectStep = () => useContext(SelectStepContext)

/** Picking a whole stage — a lane header on the canvas, or the host's outline. */
const SelectStageContext = createContext<(id: string) => void>(() => {})

/** Sets what picking a stage does. */
export const SelectStageProvider = SelectStageContext.Provider

/** The stage picker set by the nearest `SelectStageProvider`. */
export const useSelectStage = () => useContext(SelectStageContext)

/** Folding or unfolding a stage, from a folded node or a lane header. */
const ToggleFoldContext = createContext<(id: string) => void>(() => {})

/** Sets what folding or unfolding a stage does. */
export const ToggleFoldProvider = ToggleFoldContext.Provider

/** The fold toggle set by the nearest `ToggleFoldProvider`. */
export const useToggleFold = () => useContext(ToggleFoldContext)
