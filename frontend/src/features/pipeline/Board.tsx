import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useDraggable,
  useSensor,
  useSensors,
  type CollisionDetection,
} from '@dnd-kit/core'
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as MouseMove,
  type ReactNode,
  type RefObject,
} from 'react'
import type { Deal, Stage } from '../../api/types'
import type { Columns, Move } from '../../lib/board'
import { STAGES } from '../../lib/deals'
import { CardContent, cardLook } from './Card'
import { Column } from './Column'

type Place = { stage: Stage; before_id: number | null }
type Moving = { deal: Deal; by: 'mouse' | 'keyboard'; place: Place | null }

type BoardProps = {
  columns: Columns
  onMove: (move: Move) => void
  onAdd: (stage: Stage) => void
}

/** The column under the mouse, whether or not the mouse is over one of its cards. */
const columnUnderMouse: CollisionDetection = ({ pointerCoordinates, droppableRects }) => {
  if (!pointerCoordinates) return []
  const { x } = pointerCoordinates
  return [...droppableRects].filter(([, rect]) => x >= rect.left && x <= rect.right).map(([id]) => ({ id }))
}

/** Where a card dropped at this point would go, measured from what's on screen now. */
function placeAt(board: HTMLElement, x: number, y: number, movingId: number): Place | null {
  const column = [...board.querySelectorAll<HTMLElement>('[data-stage]')].find((each) => {
    const { left, right, top } = each.getBoundingClientRect()
    return x >= left && x <= right && y >= top
  })
  if (!column) return null
  const below = [...column.querySelectorAll<HTMLElement>('[data-deal]')].find((card) => {
    if (Number(card.dataset.deal) === movingId) return false
    const { top, height } = card.getBoundingClientRect()
    return y < top + height / 2
  })
  return { stage: column.dataset.stage as Stage, before_id: below ? Number(below.dataset.deal) : null }
}

/** The card's place before it was picked up. */
function currentPlace(columns: Columns, deal: Deal): Place {
  const column = columns[deal.stage]
  const next = column[column.findIndex((each) => each.id === deal.id) + 1]
  return { stage: deal.stage, before_id: next?.id ?? null }
}

const samePlace = (a: Place | null, b: Place | null) => a?.stage === b?.stage && a?.before_id === b?.before_id

/** One step from a place with an arrow key. */
function step(columns: Columns, deal: Deal, from: Place, key: string): Place {
  const others = (stage: Stage) => columns[stage].filter((each) => each.id !== deal.id)
  const indexIn = (place: Place) => {
    const index = others(place.stage).findIndex((each) => each.id === place.before_id)
    return index === -1 ? others(place.stage).length : index
  }
  const at = (stage: Stage, index: number): Place => ({
    stage,
    before_id: others(stage)[Math.max(0, index)]?.id ?? null,
  })
  const index = indexIn(from)
  if (key === 'ArrowUp') return at(from.stage, index - 1)
  if (key === 'ArrowDown') return at(from.stage, index + 1)
  const stage = STAGES[STAGES.indexOf(from.stage) + (key === 'ArrowRight' ? 1 : -1)]
  return stage ? at(stage, index) : from
}

function describe(columns: Columns, deal: Deal, place: Place): string {
  const others = columns[place.stage].filter((each) => each.id !== deal.id)
  const index = others.findIndex((each) => each.id === place.before_id)
  return `${place.stage}, position ${(index === -1 ? others.length : index) + 1} of ${others.length + 1}`
}

export function Board({ columns, onMove, onAdd }: BoardProps) {
  const board = useRef<HTMLDivElement>(null)
  const [moving, setMoving] = useState<Moving | null>(null)
  const [announcement, setAnnouncement] = useState('')
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }))
  // Lets the callbacks below stay the same between renders, so 500 cards don't redraw at each step.
  const latest = useRef({ columns, moving, onMove })
  useLayoutEffect(() => {
    latest.current = { columns, moving, onMove }
  })

  const moveTo = useCallback((place: Place | null) => {
    setMoving((current) => (current && !samePlace(current.place, place) ? { ...current, place } : current))
  }, [])

  const drop = useCallback(() => {
    const { columns, moving, onMove } = latest.current
    setMoving(null)
    if (!moving?.place) return
    const { deal, place } = moving
    if (!samePlace(place, currentPlace(columns, deal))) onMove({ id: deal.id, ...place })
    setAnnouncement(`${deal.name} dropped in ${describe(columns, deal, place)}.`)
  }, [])

  const cancel = useCallback(() => {
    const { moving } = latest.current
    if (!moving) return
    setMoving(null)
    setAnnouncement(`Move canceled. ${moving.deal.name} is still in ${moving.deal.stage}.`)
  }, [])

  // The mouse moving, or a column scrolling under it, changes where the card would land.
  const draggedId = moving?.by === 'mouse' ? moving.deal.id : null
  useEffect(() => {
    if (draggedId === null) return
    let mouse: { x: number; y: number } | null = null
    const update = () => mouse && board.current && moveTo(placeAt(board.current, mouse.x, mouse.y, draggedId))
    const track = (event: PointerEvent) => {
      mouse = { x: event.clientX, y: event.clientY }
      update()
    }
    addEventListener('pointermove', track)
    addEventListener('scroll', update, true)
    return () => {
      removeEventListener('pointermove', track)
      removeEventListener('scroll', update, true)
    }
  }, [draggedId, moveTo])

  // A card dropped in another column is drawn afresh there, so it needs the keyboard's focus back.
  const refocus = useRef<{ id: number; stage: Stage } | null>(null)
  useLayoutEffect(() => {
    if (!refocus.current || moving) return
    const { id, stage } = refocus.current
    const grip = board.current?.querySelector<HTMLElement>(`[data-stage="${stage}"] [data-grip="${id}"]`)
    if (!grip) return
    refocus.current = null
    grip.focus()
  })

  const onGripKey = useCallback(
    (event: KeyboardEvent, deal: Deal) => {
      const { columns, moving } = latest.current
      const isLifted = moving?.by === 'keyboard'
      const isPress = event.key === ' ' || event.key === 'Enter'
      if (!isLifted && !isPress) return
      if (event.key === 'Tab') return
      event.preventDefault()
      if (!isLifted) {
        const place = currentPlace(columns, deal)
        setMoving({ deal, by: 'keyboard', place })
        setAnnouncement(`${deal.name} picked up from ${describe(columns, deal, place)}.`)
      } else if (isPress) {
        refocus.current = moving.place && { id: deal.id, stage: moving.place.stage }
        drop()
      } else if (event.key === 'Escape') {
        cancel()
      } else if (event.key.startsWith('Arrow') && moving.place) {
        const place = step(columns, deal, moving.place, event.key)
        moveTo(place)
        setAnnouncement(`${describe(columns, deal, place)}.`)
      }
    },
    [cancel, drop, moveTo],
  )
  const onGripBlur = useCallback(() => {
    if (latest.current.moving?.by === 'keyboard' && !refocus.current) cancel()
  }, [cancel])

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={columnUnderMouse}
      // This screen has its own announcements, below, which say the position too.
      accessibility={{
        announcements: { onDragStart: silent, onDragOver: silent, onDragEnd: silent, onDragCancel: silent },
      }}
      onDragStart={({ active }) => {
        const id = Number(active.data.current?.card.current.dataset.deal)
        const deal = Object.values(columns)
          .flat()
          .find((each) => each.id === id)
        if (deal) setMoving({ deal, by: 'mouse', place: currentPlace(columns, deal) })
      }}
      onDragEnd={drop}
      onDragCancel={cancel}
    >
      <p id="move-help" hidden>
        Press Space to pick up the card, the arrow keys to move it, Space to drop it and Escape to cancel.
      </p>
      <p role="status" aria-live="assertive" className="sr-only">
        {announcement}
      </p>
      <DragArea board={board}>
        {STAGES.map((stage) => (
          <Column
            key={stage}
            stage={stage}
            deals={columns[stage]}
            movingId={moving?.deal.stage === stage ? moving.deal.id : null}
            isLifted={moving?.by === 'keyboard'}
            gapBefore={moving?.place?.stage === stage ? moving.place.before_id : undefined}
            onAdd={onAdd}
            onGripKey={onGripKey}
            onGripBlur={onGripBlur}
          />
        ))}
      </DragArea>
      <DragOverlay dropAnimation={null}>
        {moving?.by === 'mouse' && (
          <div className={`${cardLook} shadow-raised cursor-grabbing`}>
            <CardContent deal={moving.deal} isFloating />
          </div>
        )}
      </DragOverlay>
    </DndContext>
  )
}

type DragAreaProps = { board: RefObject<HTMLDivElement | null>; children: ReactNode }

/**
 * Makes the card that's pressed the one that's dragged. dnd-kit usually has every card listen for drags,
 * but then every card redraws when a drag starts, which is slow with hundreds of them.
 */
function DragArea({ board, children }: DragAreaProps) {
  const card = useRef<HTMLElement | null>(null)
  const { listeners, setNodeRef } = useDraggable({ id: 'card', data: { card } })
  function press(event: MouseMove) {
    card.current = (event.target as Element).closest<HTMLElement>('[data-deal]')
    if (!card.current) return
    setNodeRef(card.current)
    listeners?.onPointerDown?.(event)
  }
  return (
    <div ref={board} onPointerDown={press} className="grid min-h-0 flex-1 grid-cols-6 gap-2">
      {children}
    </div>
  )
}

const silent = () => undefined
