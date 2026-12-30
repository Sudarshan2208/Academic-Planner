import { useEffect, useMemo, useRef, useState } from 'react'
import { Icon } from './Icon'
import './comboSelect.css'

/**
 * Editable dropdown (ComboBox):
 * Opens a curated list of selectable options while allowing users
 * to type any custom value freely.
 */
export function ComboSelect({
  value = '',
  onChange,
  options = [],
  placeholder = 'Select or type…',
  required = false,
  id,
  name,
}) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef(null)

  useEffect(() => {
    if (!open) return
    function handleOutside(event) {
      if (!wrapRef.current?.contains(event.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('pointerdown', handleOutside)
    return () => document.removeEventListener('pointerdown', handleOutside)
  }, [open])

  const filtered = useMemo(() => {
    const q = String(value || '').trim().toLowerCase()
    if (!q) return options
    const matches = options.filter((opt) => opt.toLowerCase().includes(q))
    return matches.length > 0 ? matches : options
  }, [options, value])

  return (
    <div className={`combo-wrap ${open ? 'is-open' : ''}`} ref={wrapRef}>
      <input
        id={id}
        name={name}
        type="text"
        className="field-input combo-input"
        value={value}
        placeholder={placeholder}
        required={required}
        autoComplete="off"
        role="combobox"
        aria-expanded={open}
        aria-autocomplete="list"
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          onChange?.(e.target.value)
          if (!open) setOpen(true)
        }}
      />
      <button
        type="button"
        className="combo-toggle"
        tabIndex={-1}
        aria-label="Toggle options list"
        onClick={() => setOpen((prev) => !prev)}
      >
        <Icon name="chevronDown" size={14} />
      </button>

      {open && (
        <ul className="combo-menu" role="listbox">
          {filtered.map((opt) => {
            const isSelected = String(value).trim().toLowerCase() === opt.toLowerCase()
            return (
              <li key={opt} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  className={isSelected ? 'is-selected' : ''}
                  onMouseDown={(e) => {
                    e.preventDefault()
                    onChange?.(opt)
                    setOpen(false)
                  }}
                >
                  <span>{opt}</span>
                  {isSelected && <Icon name="check" size={13} />}
                </button>
              </li>
            )
          })}
          {value.trim() &&
            !options.some((opt) => opt.toLowerCase() === value.trim().toLowerCase()) && (
              <li className="combo-custom-hint">
                Using custom entry: <strong>“{value.trim()}”</strong>
              </li>
            )}
        </ul>
      )}
    </div>
  )
}
