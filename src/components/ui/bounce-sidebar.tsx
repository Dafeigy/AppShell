import { useLayoutEffect, useRef, useState, type ComponentProps } from "react"
import { arc } from "motion"
import { motion, useAnimate, useReducedMotion } from "motion/react"

export type BounceSidebarItem = { label: string; onSelect?: () => void; disabled?: boolean }

type BounceSidebarProps = Omit<ComponentProps<"ul">, "onChange"> & {
  items: BounceSidebarItem[]
  value: number
  onChange: (index: number) => void
  dotColor?: string
}

// Adapted from Rare UI's Bounce Sidebar (Swami Malode): https://github.com/swamimalode07/rare-ui/blob/main/components/ui/bounce-sidebar.tsx
// Keeps the spring-traveling indicator and adds reduced-motion handling.
export function BounceSidebar({ items, value, onChange, dotColor = "var(--app-accent)", className = "", ...props }: BounceSidebarProps) {
  const [dot, animate] = useAnimate<HTMLSpanElement>()
  const listRef = useRef<HTMLUListElement>(null)
  const itemRefs = useRef<(HTMLLIElement | null)[]>([])
  const previousY = useRef<number | null>(null)
  const previousValue = useRef<number | null>(null)
  const baseYRef = useRef<number | null>(null)
  const [baseY, setBaseY] = useState(0)
  const [ready, setReady] = useState(false)
  const reducedMotion = useReducedMotion()

  useLayoutEffect(() => {
    const moveToActive = (animateChange: boolean) => {
      const element = itemRefs.current[value]
      const firstItem = itemRefs.current[0]
      const list = listRef.current
      if (!element || !firstItem || !list || !dot.current) return

      const itemRect = element.getBoundingClientRect()
      const firstRect = firstItem.getBoundingClientRect()
      const listTop = list.getBoundingClientRect().top
      const dpr = window.devicePixelRatio || 1
      const firstY = Math.round((firstRect.top - listTop + firstRect.height / 2 - 3) * dpr) / dpr
      if (baseYRef.current !== firstY) {
        baseYRef.current = firstY
        setBaseY(firstY)
      }
      const nextY = Math.round((itemRect.top - firstRect.top + itemRect.height / 2 - firstRect.height / 2) * dpr) / dpr
      if (previousY.current !== null && Math.abs(previousY.current - nextY) < 0.5 && previousValue.current === value) return
      if (previousY.current === null && value === 0) {
        // The dot's absolute top is the first item's center, so no startup animation is needed.
      } else if (previousY.current === null || reducedMotion || !animateChange) {
        void animate(dot.current, { y: nextY }, { duration: 0 })
      } else {
        const currentY = dot.current.getBoundingClientRect().top - listTop - firstY
        const delta = nextY - currentY
        if (Math.abs(delta) < 0.5) {
          void animate(dot.current, { y: nextY }, { duration: 0 })
        } else {
          const path = arc({ strength: Math.min(0.8, 14 / Math.abs(delta)), direction: delta > 0 ? "ccw" : "cw" })
          void animate(dot.current, { y: nextY }, { duration: 0.22, ease: "easeOut", path })
        }
      }
      previousY.current = nextY
      previousValue.current = value
      setReady(true)
    }
    moveToActive(previousValue.current !== null && previousValue.current !== value)

    const observer = new ResizeObserver(() => moveToActive(false))
    if (listRef.current) observer.observe(listRef.current)
    itemRefs.current.forEach((item) => { if (item) observer.observe(item) })
    const onResize = () => moveToActive(false)
    const frame = requestAnimationFrame(() => moveToActive(false))
    void document.fonts?.ready.then(() => moveToActive(false))
    window.addEventListener("resize", onResize)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener("resize", onResize)
    }
  }, [animate, dot, reducedMotion, value])

  return (
    <ul ref={listRef} data-slot="bounce-sidebar" className={`settings-nav-list ${className}`} {...props}>
      <motion.span ref={dot} aria-hidden="true" className="settings-nav-dot" style={{ top: baseY, backgroundColor: dotColor, opacity: ready ? 1 : 0 }} />
      {items.map((item, index) => (
        <li key={`${item.label}-${index}`} ref={(node) => { itemRefs.current[index] = node }}>
          <button type="button" data-slot="bounce-sidebar-item" data-active={value === index} aria-current={value === index ? "page" : undefined} disabled={item.disabled} onClick={() => { onChange(index); item.onSelect?.() }} className="settings-nav-item">
            {item.label}
          </button>
        </li>
      ))}
    </ul>
  )
}
