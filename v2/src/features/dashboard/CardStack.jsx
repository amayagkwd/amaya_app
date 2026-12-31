import { useCallback, useEffect, useRef, useState } from 'react'
import theme from '../../theme'

/*
 * A deck of account cards, one in front and the next two peeking out above it.
 *
 * Pull the front card down (or press the down arrow) to send it to the back and bring
 * the next card forward. Push up for the previous card. The deck loops: after the last
 * card comes the first again. Buttons inside a card still work, because a drag only
 * starts once the finger has moved.
 */

const PEEK = 14            // how far each card behind shows above the one in front, in px
const THRESHOLD = 56       // drag distance that commits a change
const MOVE_TO_DRAG = 8     // movement before a press becomes a drag

// Where a card sits by its depth in the deck (0 is the front)
const DEPTHS = [
  { y: 0, s: 1, o: 1 },
  { y: -PEEK, s: 0.94, o: 1 },
  { y: -PEEK * 2, s: 0.88, o: 0.75 },
]
const HIDDEN = { y: -PEEK * 2 - 6, s: 0.84, o: 0 }

const lerp = (a, b, t) => a + (b - a) * t

export default function CardStack({ cards, index, onIndexChange, label = 'Accounts' }) {
  const n = cards.length
  const [drag, setDrag] = useState(0)          // live drag offset of the front card
  const [leaving, setLeaving] = useState(null) // key of the card being sent to the back
  const [arriving, setArriving] = useState(null) // { key, stage } for the card coming in from below
  const [settling, setSettling] = useState(null) // key of a card that jumps to the back while hidden
  const press = useRef(null)
  const dragEndedAt = useRef(0)
  const timers = useRef([])

  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms))

  const busy = leaving !== null || arriving !== null

  const goNext = useCallback(() => {
    if (n < 2 || busy) return
    const frontKey = cards[index].key
    setLeaving(frontKey)
    onIndexChange((index + 1) % n)
    later(() => {
      setLeaving(null)
      setSettling(frontKey)
      later(() => setSettling(null), 60)
    }, 380)
  }, [n, busy, cards, index, onIndexChange])

  const goPrev = useCallback(() => {
    if (n < 2 || busy) return
    const prevIndex = (index - 1 + n) % n
    const key = cards[prevIndex].key
    // Put the previous card just below the deck, out of sight, then let it rise into place
    setArriving({ key, stage: 0 })
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        setArriving({ key, stage: 1 })
        onIndexChange(prevIndex)
        later(() => setArriving(null), 420)
      }),
    )
  }, [n, busy, cards, index, onIndexChange])

  // Pointer handling: works for touch, pen and mouse
  const onPointerDown = (e) => {
    if (n < 2 || busy) return
    press.current = { id: e.pointerId, y: e.clientY, x: e.clientX, dragging: false }
  }
  const onPointerMove = (e) => {
    const p = press.current
    if (!p || p.id !== e.pointerId) return
    const dy = e.clientY - p.y
    const dx = e.clientX - p.x
    if (!p.dragging) {
      if (Math.abs(dy) < MOVE_TO_DRAG || Math.abs(dy) < Math.abs(dx)) return
      p.dragging = true
      e.currentTarget.setPointerCapture?.(e.pointerId)
    }
    // Downwards follows the finger; upwards resists, so it reads as "push"
    setDrag(dy > 0 ? dy : dy * 0.45)
  }
  const endPress = (e) => {
    const p = press.current
    press.current = null
    if (!p || !p.dragging) return
    e.currentTarget.releasePointerCapture?.(e.pointerId)
    dragEndedAt.current = Date.now()
    const committed = drag
    setDrag(0)
    if (committed > THRESHOLD) goNext()
    else if (committed < -THRESHOLD * 0.45) goPrev()
  }

  // A drag should not also count as a tap on a button inside the card
  const onClickCapture = (e) => {
    if (Date.now() - dragEndedAt.current < 300) {
      e.stopPropagation()
      e.preventDefault()
    }
  }

  const onKeyDown = (e) => {
    if (e.target !== e.currentTarget) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      goNext()
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      goPrev()
    }
  }

  const progress = Math.max(0, Math.min(1, drag / 160)) // how far the drag has brought the next card forward

  const styleFor = (card, i) => {
    const depth = (i - index + n) % n
    const ease = 'var(--ease-spring)'
    const full = `transform var(--dur-card) ${ease}, opacity var(--dur-card) ${ease}`

    if (card.key === leaving) {
      return { transform: 'translateY(105%) scale(0.98)', opacity: 0, zIndex: n + 2, transition: `transform 380ms ${ease}, opacity 300ms var(--ease-out)` }
    }
    if (arriving && card.key === arriving.key && arriving.stage === 0) {
      return { transform: 'translateY(105%) scale(0.98)', opacity: 0, zIndex: n + 2, transition: 'none' }
    }

    let spot = DEPTHS[depth] || HIDDEN
    if (depth === 0 && drag !== 0) {
      return { transform: `translateY(${drag}px) scale(1)`, opacity: 1, zIndex: n + 1, transition: 'none' }
    }
    // While pulling, the cards behind move forward a step to follow
    if (drag > 0 && depth > 0) {
      const from = DEPTHS[depth] || HIDDEN
      const to = DEPTHS[depth - 1] || HIDDEN
      spot = { y: lerp(from.y, to.y, progress), s: lerp(from.s, to.s, progress), o: lerp(from.o, to.o, progress) }
      return { transform: `translateY(${spot.y}px) scale(${spot.s})`, opacity: spot.o, zIndex: n - depth, transition: 'none' }
    }
    const settle = card.key === settling
    return {
      transform: `translateY(${spot.y}px) scale(${spot.s})`,
      opacity: spot.o,
      zIndex: depth === 0 ? n + 1 : n - depth,
      transition: settle ? `opacity 240ms var(--ease-out)` : full,
    }
  }

  const current = cards[index]

  return (
    // Cards pulled down slide out behind this edge, just under the dots, so they never pass over what follows the deck
    <div style={{ clipPath: 'inset(-16px -24px 0 -24px)', paddingBottom: 4 }}>
      <div
        role="group"
        aria-roledescription="card deck"
        aria-label={`${label}: ${current?.title || ''}, ${index + 1} of ${n}. Use the up and down arrow keys to move between cards`}
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endPress}
        onPointerCancel={endPress}
        onClickCapture={onClickCapture}
        style={{
          position: 'relative',
          paddingTop: PEEK * 2,
          touchAction: n > 1 ? 'pan-x' : 'auto',
          userSelect: 'none',
          WebkitUserSelect: 'none',
          borderRadius: 22,
          outlineOffset: 4,
        }}
      >
        <div style={{ position: 'relative', aspectRatio: '16 / 10' }}>
          {cards.map((card, i) => {
            const depth = (i - index + n) % n
            return (
              <div
                key={card.key}
                aria-hidden={depth !== 0}
                inert={depth !== 0}
                style={{
                  position: 'absolute',
                  inset: 0,
                  transformOrigin: '50% 0%',
                  willChange: 'transform',
                  pointerEvents: depth === 0 ? 'auto' : 'none',
                  ...styleFor(card, i),
                }}
              >
                {card.render()}
              </div>
            )
          })}
        </div>
      </div>

      {/* Where you are in the deck, and a hint for how to move */}
      {n > 1 && (
        <div style={{ position: 'relative', zIndex: n + 3, opacity: drag > 8 || leaving !== null ? 0 : 1, transition: 'opacity 160ms ease', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: theme.spacing.sm, marginTop: theme.spacing.md }}>
          <div style={{ display: 'flex', gap: 4 }} aria-hidden="true">
            {cards.map((card, i) => (
              <span
                key={card.key}
                style={{
                  width: i === index ? 16 : 6,
                  height: 6,
                  borderRadius: 3,
                  background: i === index ? 'var(--ink)' : 'var(--rule-strong)',
                  transition: 'background-color var(--dur-short) var(--ease-out)',
                }}
              />
            ))}
          </div>
          <span style={{ fontSize: theme.typography.small, color: 'var(--muted)' }}>Pull down for the next card</span>
        </div>
      )}
    </div>
  )
}
