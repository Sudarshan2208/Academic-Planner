import { useEffect, useMemo, useRef, useState } from 'react'
import { Icon } from './Icon'
import { toISODate } from '../../utils/taskAdapter'
import './datePicker.css'

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']

function parseYMD(str) {
  if (!str || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return null
  const [y, m, d] = str.split('-').map(Number)
  return new Date(y, m - 1, d)
}

function formatReadable(str) {
  const d = parseYMD(str)
  if (!d) return ''
  return d.toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function DatePicker({
  id,
  name,
  value = '',
  onChange,
  minDate,
  placeholder = 'Select date from calendar',
  required = false,
  optional = false,
}) {
  const [todayISO] = useState(() => toISODate(new Date()))
  const effectiveMin = minDate ?? todayISO
  const minObj = useMemo(() => parseYMD(effectiveMin) || parseYMD(todayISO), [effectiveMin, todayISO])

  const [open, setOpen] = useState(false)
  const [viewYear, setViewYear] = useState(() => {
    const base = parseYMD(value)
    return base && base >= minObj ? base.getFullYear() : minObj.getFullYear()
  })
  const [viewMonth, setViewMonth] = useState(() => {
    const base = parseYMD(value)
    return base && base >= minObj ? base.getMonth() : minObj.getMonth()
  })
  const wrapRef = useRef(null)

  useEffect(() => {
    if (!open) return
    function handleOutside(event) {
      if (!wrapRef.current?.contains(event.target)) setOpen(false)
    }
    function handleKey(event) {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', handleOutside)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('pointerdown', handleOutside)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open])

  const minYear = minObj.getFullYear()
  const minMonth = minObj.getMonth()
  const yearOptions = useMemo(
    () => Array.from({ length: 11 }, (_, i) => minYear + i),
    [minYear]
  )

  const canGoPrev =
    viewYear > minYear || (viewYear === minYear && viewMonth > minMonth)

  function handleOpenToggle() {
    if (!open) {
      const selected = parseYMD(value)
      if (selected && selected >= minObj) {
        setViewYear(selected.getFullYear())
        setViewMonth(selected.getMonth())
      } else {
        setViewYear(minYear)
        setViewMonth(minMonth)
      }
    }
    setOpen((prev) => !prev)
  }

  function handlePrevMonth() {
    if (!canGoPrev) return
    if (viewMonth === 0) {
      setViewYear((y) => y - 1)
      setViewMonth(11)
    } else {
      setViewMonth((m) => m - 1)
    }
  }

  function handleNextMonth() {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1)
      setViewMonth(0)
    } else {
      setViewMonth((m) => m + 1)
    }
  }

  function handleYearChange(nextYear) {
    setViewYear(nextYear)
    if (nextYear === minYear && viewMonth < minMonth) {
      setViewMonth(minMonth)
    }
  }

  const cells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay()
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate()
    const list = []
    for (let i = 0; i < firstDay; i += 1) list.push(null)
    for (let day = 1; day <= daysInMonth; day += 1) {
      const iso = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
      list.push({
        day,
        iso,
        isPast: iso < effectiveMin,
        isToday: iso === todayISO,
        isSelected: iso === value,
      })
    }
    return list
  }, [viewYear, viewMonth, effectiveMin, todayISO, value])

  return (
    <div className="dp-wrap" ref={wrapRef}>
      <button
        id={id}
        name={name}
        type="button"
        className={`dp-trigger ${open ? 'is-open' : ''} ${!value ? 'is-empty' : ''}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={handleOpenToggle}
      >
        <Icon name="calendar" size={14} className="dp-trigger-icon" />
        <span className="dp-trigger-text">
          {value ? formatReadable(value) : placeholder}
        </span>
        <Icon name="chevronDown" size={13} className="dp-trigger-caret" />
      </button>

      {/* Hidden input preserves native required check semantics */}
      {required && (
        <input
          tabIndex={-1}
          aria-hidden="true"
          className="dp-hidden-input"
          value={value}
          onChange={() => {}}
          required
        />
      )}

      {open && (
        <div className="dp-popover" role="dialog" aria-label="Choose date">
          <div className="dp-head">
            <button
              type="button"
              className="dp-nav-btn"
              disabled={!canGoPrev}
              onClick={handlePrevMonth}
              aria-label="Previous month"
            >
              <Icon name="chevronLeft" size={14} />
            </button>

            <div className="dp-selects">
              <select
                aria-label="Select month"
                value={viewMonth}
                onChange={(e) => setViewMonth(Number(e.target.value))}
              >
                {MONTHS.map((label, idx) => (
                  <option
                    key={label}
                    value={idx}
                    disabled={viewYear === minYear && idx < minMonth}
                  >
                    {label}
                  </option>
                ))}
              </select>

              <select
                aria-label="Select year"
                value={viewYear}
                onChange={(e) => handleYearChange(Number(e.target.value))}
              >
                {yearOptions.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              className="dp-nav-btn"
              onClick={handleNextMonth}
              aria-label="Next month"
            >
              <Icon name="chevronRight" size={14} />
            </button>
          </div>

          <div className="dp-weekdays" aria-hidden="true">
            {WEEKDAYS.map((wd) => (
              <span key={wd}>{wd}</span>
            ))}
          </div>

          <div className="dp-grid">
            {cells.map((cell, idx) =>
              cell === null ? (
                <span key={`empty-${idx}`} className="dp-empty" />
              ) : (
                <button
                  key={cell.iso}
                  type="button"
                  disabled={cell.isPast}
                  title={cell.isPast ? 'Past dates are blocked' : cell.iso}
                  className={`dp-day ${cell.isToday ? 'is-today' : ''} ${cell.isSelected ? 'is-selected' : ''} ${cell.isPast ? 'is-past' : ''}`}
                  onClick={() => {
                    onChange?.(cell.iso)
                    setOpen(false)
                  }}
                >
                  {cell.day}
                </button>
              )
            )}
          </div>

          <div className="dp-footer">
            <button
              type="button"
              className="dp-foot-btn"
              disabled={todayISO < effectiveMin}
              onClick={() => {
                onChange?.(todayISO)
                setOpen(false)
              }}
            >
              Today
            </button>
            {optional && value && (
              <button
                type="button"
                className="dp-foot-btn is-muted"
                onClick={() => {
                  onChange?.('')
                  setOpen(false)
                }}
              >
                Clear
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
