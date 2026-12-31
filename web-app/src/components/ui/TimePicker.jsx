import { useEffect, useMemo, useRef, useState } from 'react'
import { Icon } from './Icon'
import './timePicker.css'

const ITEM_HEIGHT = 36
const HOURS_12 = Array.from({ length: 12 }, (_, i) => i + 1)
const MINUTES_60 = Array.from({ length: 60 }, (_, i) => i)
const PERIODS = ['AM', 'PM']

function parseHHMM(value) {
  if (!value || typeof value !== 'string' || !value.includes(':')) {
    return { hour12: 9, minute: 0, period: 'AM' }
  }
  const [hRaw, mRaw] = value.split(':')
  const h24 = Number.parseInt(hRaw, 10)
  const m = Number.parseInt(mRaw, 10)
  if (!Number.isFinite(h24) || !Number.isFinite(m)) {
    return { hour12: 9, minute: 0, period: 'AM' }
  }
  const clampedH = Math.min(23, Math.max(0, h24))
  const clampedM = Math.min(59, Math.max(0, m))
  const period = clampedH >= 12 ? 'PM' : 'AM'
  const hour12 = clampedH % 12 === 0 ? 12 : clampedH % 12
  return { hour12, minute: clampedM, period }
}

function toHHMM(hour12, minute, period) {
  let h24 = hour12 % 12
  if (period === 'PM') h24 += 12
  return `${String(h24).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
}

function format12Hour(hour12, minute, period) {
  return `${String(hour12).padStart(2, '0')}:${String(minute).padStart(2, '0')} ${period}`
}

function WheelColumn({ items, selectedValue, onSelect, formatItem, ariaLabel }) {
  const scrollRef = useRef(null)
  const scrollTimerRef = useRef(null)
  const isUserScrollingRef = useRef(false)

  // Snap to selectedValue when opened or changed externally
  useEffect(() => {
    const el = scrollRef.current
    if (!el || isUserScrollingRef.current) return
    const idx = items.indexOf(selectedValue)
    if (idx < 0) return
    const targetTop = idx * ITEM_HEIGHT
    if (Math.abs(el.scrollTop - targetTop) > 2) {
      el.scrollTop = targetTop
    }
  }, [items, selectedValue])

  useEffect(() => {
    return () => {
      if (scrollTimerRef.current) window.clearTimeout(scrollTimerRef.current)
    }
  }, [])

  function handleScroll() {
    const el = scrollRef.current
    if (!el) return
    isUserScrollingRef.current = true
    if (scrollTimerRef.current) window.clearTimeout(scrollTimerRef.current)

    scrollTimerRef.current = window.setTimeout(() => {
      const idx = Math.round(el.scrollTop / ITEM_HEIGHT)
      const clamped = Math.min(items.length - 1, Math.max(0, idx))
      const val = items[clamped]
      isUserScrollingRef.current = false
      if (val !== undefined && val !== selectedValue) {
        onSelect(val)
      }
      // Gently align to exact slot center
      el.scrollTo({ top: clamped * ITEM_HEIGHT, behavior: 'smooth' })
    }, 90)
  }

  function handleItemClick(item, idx) {
    const el = scrollRef.current
    if (el) {
      el.scrollTo({ top: idx * ITEM_HEIGHT, behavior: 'smooth' })
    }
    if (item !== selectedValue) {
      onSelect(item)
    }
  }

  function stepBy(delta) {
    const currentIdx = items.indexOf(selectedValue)
    const nextIdx = Math.min(items.length - 1, Math.max(0, (currentIdx < 0 ? 0 : currentIdx) + delta))
    const nextVal = items[nextIdx]
    const el = scrollRef.current
    if (el) {
      el.scrollTo({ top: nextIdx * ITEM_HEIGHT, behavior: 'smooth' })
    }
    if (nextVal !== undefined && nextVal !== selectedValue) {
      onSelect(nextVal)
    }
  }

  return (
    <div className="tp-wheel-col" aria-label={ariaLabel}>
      <button
        type="button"
        className="tp-wheel-step-btn is-up"
        onClick={() => stepBy(-1)}
        aria-label={`Previous ${ariaLabel.toLowerCase()}`}
        tabIndex={-1}
      >
        <Icon name="chevronUp" size={12} />
      </button>
      <div
        ref={scrollRef}
        className="tp-wheel-scroll"
        onScroll={handleScroll}
        role="listbox"
        aria-label={ariaLabel}
      >
        <div className="tp-wheel-spacer" aria-hidden="true" />
        {items.map((item, idx) => {
          const isSelected = item === selectedValue
          return (
            <button
              key={item}
              type="button"
              role="option"
              aria-selected={isSelected}
              className={`tp-wheel-item ${isSelected ? 'is-selected' : ''}`}
              onClick={() => handleItemClick(item, idx)}
            >
              {formatItem ? formatItem(item) : String(item).padStart(2, '0')}
            </button>
          )
        })}
        <div className="tp-wheel-spacer" aria-hidden="true" />
      </div>
      <button
        type="button"
        className="tp-wheel-step-btn is-down"
        onClick={() => stepBy(1)}
        aria-label={`Next ${ariaLabel.toLowerCase()}`}
        tabIndex={-1}
      >
        <Icon name="chevronDown" size={12} />
      </button>
    </div>
  )
}

export function TimePicker({
  id,
  value = '09:00',
  onChange,
  align = 'left',
  disabled = false,
}) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef(null)

  const parsed = useMemo(() => parseHHMM(value), [value])
  const displayText = useMemo(
    () => format12Hour(parsed.hour12, parsed.minute, parsed.period),
    [parsed]
  )

  useEffect(() => {
    if (!open) return
    function handleOutside(e) {
      if (!wrapRef.current?.contains(e.target)) setOpen(false)
    }
    function handleEsc(e) {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', handleOutside)
    document.addEventListener('keydown', handleEsc)
    return () => {
      document.removeEventListener('pointerdown', handleOutside)
      document.removeEventListener('keydown', handleEsc)
    }
  }, [open])

  function emitChange(nextHour12, nextMinute, nextPeriod) {
    onChange?.(toHHMM(nextHour12, nextMinute, nextPeriod))
  }

  return (
    <div className={`tp-wrap ${open ? 'is-open' : ''}`} ref={wrapRef}>
      <button
        id={id}
        type="button"
        disabled={disabled}
        className={`tp-trigger ${open ? 'is-open' : ''}`}
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <Icon name="clock" size={14} className="tp-trigger-icon" />
        <span className="tp-trigger-text font-mono">{displayText}</span>
        <Icon name="chevronDown" size={13} className="tp-trigger-caret" />
      </button>

      {open && (
        <div
          className={`tp-popover ${align === 'right' ? 'is-right' : ''}`}
          role="dialog"
          aria-label="Scroll to pick time"
        >
          <div className="tp-head">
            <span className="tp-head-label">Scroll to set time</span>
            <strong className="tp-head-readout font-mono">{displayText}</strong>
          </div>

          <div className="tp-labels font-mono" aria-hidden="true">
            <span>HR</span>
            <span>MIN</span>
            <span>AM/PM</span>
          </div>

          <div className="tp-wheels-frame">
            <div className="tp-center-band" aria-hidden="true" />
            <div className="tp-fade tp-fade-top" aria-hidden="true" />
            <div className="tp-fade tp-fade-bottom" aria-hidden="true" />

            <WheelColumn
              items={HOURS_12}
              selectedValue={parsed.hour12}
              onSelect={(h) => emitChange(h, parsed.minute, parsed.period)}
              ariaLabel="Hour"
            />
            <span className="tp-colon" aria-hidden="true">:</span>
            <WheelColumn
              items={MINUTES_60}
              selectedValue={parsed.minute}
              onSelect={(m) => emitChange(parsed.hour12, m, parsed.period)}
              ariaLabel="Minute"
            />
            <WheelColumn
              items={PERIODS}
              selectedValue={parsed.period}
              onSelect={(p) => emitChange(parsed.hour12, parsed.minute, p)}
              formatItem={(p) => p}
              ariaLabel="Period AM or PM"
            />
          </div>

          <div className="tp-footer">
            <span className="tp-hint">Scroll or click any number</span>
            <button
              type="button"
              className="tp-done-btn"
              onClick={() => setOpen(false)}
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
