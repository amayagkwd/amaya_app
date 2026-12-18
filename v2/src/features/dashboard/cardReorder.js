import { useCallback, useEffect, useRef } from 'react'

/** Payment card keys, in their default order */
export const CARD_KEYS = ['bank', 'bank2', 'credit', 'cash']

const LONG_PRESS_MS = 1000   // hold this long to pick a card up
const MOVE_TOLERANCE = 10    // moving more than this before the hold cancels it (so scrolling still works)

/**
 * Cards order: enabled cards first, in the saved order; disabled cards after them.
 * @param {string[]|null} savedOrder   the order saved in settings (or null)
 * @param {Record<string, boolean>} enabled
 */
export function orderedCardKeys(savedOrder, enabled) {
  const base = Array.isArray(savedOrder) && savedOrder.length === CARD_KEYS.length && CARD_KEYS.every((k) => savedOrder.includes(k))
    ? savedOrder
    : CARD_KEYS
  return [...base].sort((a, b) => (enabled[a] ? 0 : 1) - (enabled[b] ? 0 : 1))
}

/**
 * Long-press to pick up a card, then drag it left or right to a new place.
 * Works with a finger on a phone and with the mouse on a laptop.
 *
 * @param {object} options
 * @param {React.RefObject} options.containerRef  the horizontal row of cards
 * @param {string[]} options.order                the cards in their current visible order
 * @param {(next: string[]) => void} options.onCommit  called with the new order when dropped
 * @param {(active: boolean) => void} options.onDragChange  true while a card is being dragged
 * @returns {{ bindCard: (key: string) => object }}  props to spread on each card
 */
export function useCardReorder({ containerRef, order, onCommit, onDragChange }) {
  const orderRef = useRef(order)
  const commitRef = useRef(onCommit)
  const changeRef = useRef(onDragChange)
  const press = useRef(null)  // a card that is being held, before the long press completes
  const drag = useRef(null)   // the card being dragged

  orderRef.current = order
  commitRef.current = onCommit
  changeRef.current = onDragChange

  // Put a card back the way it was if the hold is let go too early
  const cancelPress = useCallback(() => {
    if (press.current) {
      clearTimeout(press.current.timer)
      const el = press.current.el
      if (el) {
        el.style.transition = 'transform 150ms ease, box-shadow 150ms ease'
        el.style.transform = ''
        el.style.boxShadow = ''
      }
      press.current = null
    }
  }, [])

  const preventScroll = useCallback((e) => {
    if (drag.current) e.preventDefault()
  }, [])

  const onMove = useCallback((e) => {
    const d = drag.current
    if (!d) return
    d.dx = e.clientX - d.startX
    d.el.style.transform = `translateX(${d.dx}px) translateY(-10px) scale(1.06)`
    const raw = d.startIndex + Math.round(d.dx / d.width)
    d.targetIndex = Math.max(0, Math.min(orderRef.current.length - 1, raw))
  }, [])

  const endDrag = useCallback(() => {
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onUp)
    window.removeEventListener('pointercancel', onUp)
    window.removeEventListener('touchmove', preventScroll)
    const container = containerRef.current
    if (container) {
      container.style.overflowX = ''
      container.style.touchAction = ''
    }
    changeRef.current(false)
  }, [containerRef, onMove, preventScroll])

  const onUp = useCallback(() => {
    const d = drag.current
    if (!d) return
    drag.current = null
    d.el.style.transition = 'transform 200ms ease, box-shadow 200ms ease'
    d.el.style.transform = ''
    d.el.style.zIndex = ''
    d.el.style.boxShadow = ''
    endDrag()

    if (d.targetIndex !== d.startIndex) {
      const next = [...orderRef.current]
      next.splice(next.indexOf(d.key), 1)
      next.splice(d.targetIndex, 0, d.key)
      commitRef.current(next)
    }
  }, [endDrag])

  const startDrag = useCallback((key, startX) => {
    const container = containerRef.current
    if (!container) return
    const el = container.querySelector(`.payment-card-${key}`)
    if (!el) return
    const current = orderRef.current
    const startIndex = current.indexOf(key)

    drag.current = { key, el, startX, startIndex, targetIndex: startIndex, width: container.clientWidth || 300, dx: 0 }
    press.current = null

    container.style.overflowX = 'hidden'
    container.style.touchAction = 'none'
    el.style.transition = 'transform 180ms ease, box-shadow 180ms ease'
    el.style.zIndex = '1003'
    el.style.boxShadow = '0 0 0 2px rgba(124, 111, 255, 0.9), 0 28px 60px rgba(124, 111, 255, 0.45)'
    el.style.transform = 'translateY(-10px) scale(1.06)'
    if (navigator.vibrate) navigator.vibrate(12)

    changeRef.current(true)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    window.addEventListener('touchmove', preventScroll, { passive: false })
  }, [containerRef, onMove, onUp, preventScroll])

  // Clean up if the screen closes mid-drag or mid-press
  useEffect(() => () => {
    cancelPress()
    if (drag.current) endDrag()
  }, [cancelPress, endDrag])

  const bindCard = useCallback((key) => ({
    onPointerDown: (e) => {
      if (drag.current || e.button > 0) return
      cancelPress()
      const startX = e.clientX
      const el = e.currentTarget
      // Visible feedback while holding: the card starts to glow and tighten
      el.style.transition = `transform ${LONG_PRESS_MS}ms linear, box-shadow ${LONG_PRESS_MS}ms linear`
      el.style.transform = 'scale(0.97)'
      el.style.boxShadow = '0 0 0 2px rgba(124, 111, 255, 0.6), 0 0 24px rgba(124, 111, 255, 0.35)'
      press.current = {
        x: startX,
        y: e.clientY,
        el,
        timer: setTimeout(() => startDrag(key, startX), LONG_PRESS_MS)
      }
    },
    onPointerMove: (e) => {
      if (!press.current) return
      if (Math.abs(e.clientX - press.current.x) > MOVE_TOLERANCE || Math.abs(e.clientY - press.current.y) > MOVE_TOLERANCE) {
        cancelPress()
      }
    },
    onPointerUp: cancelPress,
    onPointerCancel: cancelPress,
    onPointerLeave: cancelPress,
    onContextMenu: (e) => { if (press.current || drag.current) e.preventDefault() }
  }), [cancelPress, startDrag])

  return { bindCard }
}
