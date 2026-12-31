import { useMemo, useState } from 'react'
import { Icon } from '../../components/ui/Icon'
import { TimePicker } from '../../components/ui/TimePicker'
import { useSleepSettings } from './hooks/useSleepSettings'
import {
  DAY_LABELS,
  calculateSleepDurationMinutes,
  formatDurationHoursMinutes,
  getDayTimelineSegments,
  sessionConflictsWithCommitment,
  sessionConflictsWithSleep,
  validateSleepSettings,
} from './utils/sleepUtils'
import { parseTimeToMinutes } from '../study-planner/utils/sessionUtils'
import { formatHours, toISODate } from '../../utils/taskAdapter'
import './sleepSettings.css'

const BREAK_PRESETS = [0, 5, 10, 15, 30]
const CATEGORIES = ['Class', 'Commute', 'Lab', 'Personal', 'Other']

function findNextDateForWeekday(targetDay) {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  for (let i = 0; i < 7; i += 1) {
    if (d.getDay() === targetDay) return toISODate(d)
    d.setDate(d.getDate() + 1)
  }
  return toISODate(d)
}

function DayCoverageBar({ label, dateStr, sleepSettings }) {
  const segments = useMemo(
    () => getDayTimelineSegments(dateStr, [], sleepSettings),
    [dateStr, sleepSettings]
  )

  return (
    <div className="tc-bar-block">
      <div className="tc-bar-head">
        <strong>{label}</strong>
        <span className="font-mono">00:00 — 24:00</span>
      </div>
      <div className="tc-bar-track" aria-label={`${label} 24-hour coverage`}>
        {segments.map((seg, idx) => (
          <div
            key={`${seg.type}-${idx}`}
            className={`tc-seg is-${seg.type}`}
            title={`${seg.label}: ${Math.round(seg.end - seg.start)} min`}
            style={{
              left: `${(seg.start / 1440) * 100}%`,
              width: `${((seg.end - seg.start) / 1440) * 100}%`,
            }}
          />
        ))}
      </div>
      <div className="tc-bar-ticks font-mono" aria-hidden="true">
        <span>00</span>
        <span>06</span>
        <span>12</span>
        <span>18</span>
        <span>24</span>
      </div>
    </div>
  )
}

export function SleepSettingsPage({ sleepState, sessions = [] }) {
  const internalSleepState = useSleepSettings()
  const { sleepSettings, updateSleepSettings, resetSleepSettings } =
    sleepState || internalSleepState

  const [form, setForm] = useState(sleepSettings)
  const [errors, setErrors] = useState({})
  const [savedNotice, setSavedNotice] = useState(false)

  // New irremovable commitment block form
  const [blockForm, setBlockForm] = useState({
    title: '',
    category: 'Class',
    days: [1, 2, 3, 4, 5],
    startTime: '09:00',
    endTime: '16:00',
  })
  const [blockError, setBlockError] = useState('')

  const blockedBlocks = useMemo(
    () => (Array.isArray(form.blockedBlocks) ? form.blockedBlocks : []),
    [form.blockedBlocks]
  )

  const weekdayDuration = calculateSleepDurationMinutes(
    form.weekday.bedtime,
    form.weekday.wakeTime
  )
  const weekendDuration = calculateSleepDurationMinutes(
    form.weekend.bedtime,
    form.weekend.wakeTime
  )

  const impact = useMemo(() => {
    const weeklySleepMinutes =
      (Number.isFinite(weekdayDuration) ? weekdayDuration * 5 : 0) +
      (Number.isFinite(weekendDuration) ? weekendDuration * 2 : 0)

    const weeklyCommitmentMinutes = blockedBlocks.reduce((sum, b) => {
      const s = parseTimeToMinutes(b.startTime)
      const e = parseTimeToMinutes(b.endTime)
      if (Number.isNaN(s) || Number.isNaN(e) || e <= s) return sum
      return sum + (e - s) * (Array.isArray(b.days) ? b.days.length : 0)
    }, 0)

    const netFreeHours = Math.max(
      0,
      (168 * 60 - weeklySleepMinutes - weeklyCommitmentMinutes) / 60
    )

    const conflicts = sessions.filter(
      (s) =>
        sessionConflictsWithSleep(s, form) ||
        Boolean(sessionConflictsWithCommitment(s, form))
    )

    return {
      weeklySleepHours: weeklySleepMinutes / 60,
      weeklyCommitmentHours: weeklyCommitmentMinutes / 60,
      netFreeHours,
      conflicts,
    }
  }, [weekdayDuration, weekendDuration, blockedBlocks, sessions, form])

  const [sampleWeekdayISO] = useState(() => findNextDateForWeekday(1))
  const [sampleWeekendISO] = useState(() => findNextDateForWeekday(6))

  const handleTimeChange = (period, field, value) => {
    setSavedNotice(false)
    setForm((prev) => ({
      ...prev,
      [period]: { ...prev[period], [field]: value },
    }))
    setErrors((prev) => {
      const next = { ...prev }
      delete next[`${period}.${field}`]
      delete next[`${period}.duration`]
      return next
    })
  }

  const handleBreakChange = (value) => {
    setSavedNotice(false)
    setForm((prev) => ({ ...prev, breakMinutes: value }))
  }

  function toggleBlockDay(dayId) {
    setBlockForm((prev) => ({
      ...prev,
      days: prev.days.includes(dayId)
        ? prev.days.filter((d) => d !== dayId)
        : [...prev.days, dayId],
    }))
  }

  function handleAddBlock(e) {
    e.preventDefault()
    setBlockError('')
    const title = blockForm.title.trim()
    if (!title) {
      setBlockError('Enter a name for this fixed commitment (e.g., Daily Class Hours).')
      return
    }
    if (blockForm.days.length === 0) {
      setBlockError('Select at least one day of the week.')
      return
    }
    const startM = parseTimeToMinutes(blockForm.startTime)
    const endM = parseTimeToMinutes(blockForm.endTime)
    if (Number.isNaN(startM) || Number.isNaN(endM) || endM <= startM) {
      setBlockError('End time must be after start time.')
      return
    }

    const created = {
      id: `blk-${Date.now()}`,
      title,
      category: blockForm.category,
      days: [...blockForm.days],
      startTime: blockForm.startTime,
      endTime: blockForm.endTime,
    }
    const nextForm = {
      ...form,
      blockedBlocks: [...blockedBlocks, created],
    }
    setForm(nextForm)
    updateSleepSettings(nextForm)
    setBlockForm((prev) => ({ ...prev, title: '' }))
    setSavedNotice(true)
  }

  function handleRemoveBlock(id) {
    const nextForm = {
      ...form,
      blockedBlocks: blockedBlocks.filter((b) => b.id !== id),
    }
    setForm(nextForm)
    updateSleepSettings(nextForm)
    setSavedNotice(true)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const validation = validateSleepSettings(form)
    if (!validation.valid) {
      setErrors(validation.errors)
      setSavedNotice(false)
      return
    }
    updateSleepSettings(form)
    setErrors({})
    setSavedNotice(true)
  }

  const handleReset = () => {
    resetSleepSettings()
    setForm({
      weekday: { bedtime: '23:00', wakeTime: '07:00' },
      weekend: { bedtime: '00:00', wakeTime: '08:00' },
      breakMinutes: 15,
      blockedBlocks: [],
    })
    setErrors({})
    setSavedNotice(true)
  }

  return (
    <section className="ss-container">
      <header className="page-header is-sleep">
        <div className="page-header-copy">
          <p className="eyebrow">Protected daily hours</p>
          <h1>Time &amp; Commitments</h1>
          <p>
            Block out daily irremovable commitments (like class hours or commute) and sleep hours. The planner and smart scheduler never allot tasks inside these protected windows.
          </p>
        </div>
      </header>

      {/* SUMMARY STRIP */}
      <div className="tc-summary-strip">
        <article className="tc-kpi is-sleep">
          <span>Sleep / Week</span>
          <strong className="font-mono">{formatHours(impact.weeklySleepHours)}</strong>
          <small>Protected rest allotment</small>
        </article>
        <article className="tc-kpi is-commit">
          <span>Fixed Commitments / Week</span>
          <strong className="font-mono">{formatHours(impact.weeklyCommitmentHours)}</strong>
          <small>{blockedBlocks.length} recurring block{blockedBlocks.length === 1 ? '' : 's'}</small>
        </article>
        <article className="tc-kpi is-free">
          <span>Open Free Capacity / Week</span>
          <strong className="font-mono">{formatHours(impact.netFreeHours)}</strong>
          <small>Available for study &amp; goals</small>
        </article>
      </div>

      {/* VISUAL 24-HOUR COVERAGE */}
      <section className="ss-card folio-card">
        <div className="ss-card-header">
          <div>
            <h2>Daily 24-Hour Coverage Map</h2>
            <p className="ss-card-sub">
              Green open stretches show where the scheduler is allowed to allot your tasks.
            </p>
          </div>
          <div className="tc-legend font-mono">
            <span><i className="is-free" /> Free</span>
            <span><i className="is-commit" /> Fixed</span>
            <span><i className="is-sleep" /> Sleep</span>
          </div>
        </div>

        <div className="tc-bars-grid">
          <DayCoverageBar
            label="Typical Weekday (Mon)"
            dateStr={sampleWeekdayISO}
            sleepSettings={form}
          />
          <DayCoverageBar
            label="Typical Weekend (Sat)"
            dateStr={sampleWeekendISO}
            sleepSettings={form}
          />
        </div>

        {impact.conflicts.length > 0 && (
          <div className="ss-conflict-note" role="status">
            <Icon name="alert" size={14} />
            <span>
              {impact.conflicts.length} existing study session
              {impact.conflicts.length === 1 ? ' overlaps' : 's overlap'} with your sleep or fixed commitments.
            </span>
          </div>
        )}
      </section>

      {/* IRREMOVABLE DAILY COMMITMENTS */}
      <div className="tc-split">
        <form className="ss-card folio-card" onSubmit={handleAddBlock}>
          <div className="ss-card-header">
            <div>
              <h2>Add Fixed Commitment</h2>
              <p className="ss-card-sub">
                Daily classes, labs, commute, or work you cannot move.
              </p>
            </div>
          </div>

          {blockError && (
            <div className="auth-error-box" role="alert" style={{ marginBottom: 0 }}>
              <Icon name="alert" size={14} />
              <span>{blockError}</span>
            </div>
          )}

          <div className="ss-field-row">
            <label className="field-label">
              Commitment Name *
              <input
                className="field-input"
                value={blockForm.title}
                onChange={(e) => setBlockForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="e.g., Daily Class Hours"
              />
            </label>
            <label className="field-label">
              Category
              <select
                className="field-select"
                value={blockForm.category}
                onChange={(e) => setBlockForm((p) => ({ ...p, category: e.target.value }))}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="field-label">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
              <span>Repeats On</span>
              <div style={{ display: 'flex', gap: '5px' }}>
                <button
                  type="button"
                  className="tc-quick-btn"
                  onClick={() => setBlockForm((p) => ({ ...p, days: [1, 2, 3, 4, 5] }))}
                >
                  Mon–Fri
                </button>
                <button
                  type="button"
                  className="tc-quick-btn"
                  onClick={() => setBlockForm((p) => ({ ...p, days: [0, 6] }))}
                >
                  Sat–Sun
                </button>
                <button
                  type="button"
                  className="tc-quick-btn"
                  onClick={() => setBlockForm((p) => ({ ...p, days: [0, 1, 2, 3, 4, 5, 6] }))}
                >
                  Every day
                </button>
              </div>
            </div>
            <div className="tc-day-pills">
              {DAY_LABELS.map((d) => {
                const active = blockForm.days.includes(d.id)
                return (
                  <button
                    key={d.id}
                    type="button"
                    className={active ? 'is-active' : ''}
                    onClick={() => toggleBlockDay(d.id)}
                  >
                    {d.short}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="ss-field-row">
            <div className="field-label">
              <label htmlFor="tc-block-start">Start Time</label>
              <TimePicker
                id="tc-block-start"
                value={blockForm.startTime}
                onChange={(val) => setBlockForm((p) => ({ ...p, startTime: val }))}
              />
            </div>
            <div className="field-label">
              <label htmlFor="tc-block-end">End Time</label>
              <TimePicker
                id="tc-block-end"
                value={blockForm.endTime}
                align="right"
                onChange={(val) => setBlockForm((p) => ({ ...p, endTime: val }))}
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary">
            <Icon name="plus" size={14} />
            Add blocked commitment
          </button>
        </form>

        <section className="ss-card folio-card">
          <div className="ss-card-header">
            <div>
              <h2>Saved Commitments ({blockedBlocks.length})</h2>
              <p className="ss-card-sub">
                Always blocked out from free time and task scheduling.
              </p>
            </div>
          </div>

          {blockedBlocks.length === 0 ? (
            <div className="panel-empty-box">
              <p>
                No fixed commitments added yet. Add your daily class hours, commute, or lab timings to protect them automatically.
              </p>
            </div>
          ) : (
            <div className="tc-block-list">
              {blockedBlocks.map((b) => {
                const dayNames = DAY_LABELS.filter((d) => b.days.includes(d.id))
                  .map((d) => d.short)
                  .join(', ')
                const dur = parseTimeToMinutes(b.endTime) - parseTimeToMinutes(b.startTime)
                return (
                  <article key={b.id} className="tc-block-item">
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '7px', marginBottom: '3px' }}>
                        <span className="badge badge-warning">{b.category}</span>
                        <span className="font-mono" style={{ fontSize: '11.5px', fontWeight: 600 }}>
                          {b.startTime} – {b.endTime}
                        </span>
                        <span className="font-mono" style={{ fontSize: '10.5px', color: 'var(--color-text-muted)' }}>
                          ({formatDurationHoursMinutes(dur)})
                        </span>
                      </div>
                      <strong>{b.title}</strong>
                      <small>{dayNames}</small>
                    </div>
                    <button
                      type="button"
                      className="btn btn-danger-ghost btn-icon"
                      onClick={() => handleRemoveBlock(b.id)}
                      aria-label={`Remove ${b.title}`}
                    >
                      <Icon name="trash" size={14} />
                    </button>
                  </article>
                )
              })}
            </div>
          )}
        </section>
      </div>

      {/* SLEEP HOURS & BREAK BUFFER */}
      <form onSubmit={handleSubmit} className="ss-form" noValidate>
        <div className="ss-cards-grid">
          <section className="ss-card folio-card" aria-labelledby="ss-weekday-heading">
            <div className="ss-card-header">
              <div>
                <h2 id="ss-weekday-heading">Weekday Sleep Allotment</h2>
                <p className="ss-card-sub">Monday – Friday</p>
              </div>
              <span className="badge badge-primary font-mono">
                {formatDurationHoursMinutes(weekdayDuration)}
              </span>
            </div>

            <div className="ss-field-row">
              <div className="field-label">
                <label htmlFor="ss-weekday-bedtime">Bedtime</label>
                <TimePicker
                  id="ss-weekday-bedtime"
                  value={form.weekday.bedtime}
                  onChange={(val) => handleTimeChange('weekday', 'bedtime', val)}
                />
                {errors['weekday.bedtime'] && (
                  <span className="ss-error">{errors['weekday.bedtime']}</span>
                )}
              </div>

              <div className="field-label">
                <label htmlFor="ss-weekday-wake">Wake-up Time</label>
                <TimePicker
                  id="ss-weekday-wake"
                  value={form.weekday.wakeTime}
                  align="right"
                  onChange={(val) => handleTimeChange('weekday', 'wakeTime', val)}
                />
                {errors['weekday.wakeTime'] && (
                  <span className="ss-error">{errors['weekday.wakeTime']}</span>
                )}
              </div>
            </div>
            {errors['weekday.duration'] && (
              <span className="ss-error">{errors['weekday.duration']}</span>
            )}
          </section>

          <section className="ss-card folio-card" aria-labelledby="ss-weekend-heading">
            <div className="ss-card-header">
              <div>
                <h2 id="ss-weekend-heading">Weekend Sleep Allotment</h2>
                <p className="ss-card-sub">Saturday – Sunday</p>
              </div>
              <span className="badge badge-info font-mono">
                {formatDurationHoursMinutes(weekendDuration)}
              </span>
            </div>

            <div className="ss-field-row">
              <div className="field-label">
                <label htmlFor="ss-weekend-bedtime">Bedtime</label>
                <TimePicker
                  id="ss-weekend-bedtime"
                  value={form.weekend.bedtime}
                  onChange={(val) => handleTimeChange('weekend', 'bedtime', val)}
                />
                {errors['weekend.bedtime'] && (
                  <span className="ss-error">{errors['weekend.bedtime']}</span>
                )}
              </div>

              <div className="field-label">
                <label htmlFor="ss-weekend-wake">Wake-up Time</label>
                <TimePicker
                  id="ss-weekend-wake"
                  value={form.weekend.wakeTime}
                  align="right"
                  onChange={(val) => handleTimeChange('weekend', 'wakeTime', val)}
                />
                {errors['weekend.wakeTime'] && (
                  <span className="ss-error">{errors['weekend.wakeTime']}</span>
                )}
              </div>
            </div>
            {errors['weekend.duration'] && (
              <span className="ss-error">{errors['weekend.duration']}</span>
            )}
          </section>
        </div>

        <section className="ss-card folio-card" aria-labelledby="ss-break-heading">
          <div className="ss-card-header">
            <div>
              <h2 id="ss-break-heading">Break Buffer Between Study Blocks</h2>
              <p className="ss-card-sub">
                Minimum breathing room kept between consecutive allotted study sessions.
              </p>
            </div>
            <span className="badge badge-warning font-mono">{form.breakMinutes} min</span>
          </div>

          <div className="ss-break-row">
            <div className="ss-preset-group" role="group" aria-label="Break duration presets">
              {BREAK_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className={`ss-preset-btn ${Number(form.breakMinutes) === preset ? 'is-active' : ''}`}
                  onClick={() => handleBreakChange(preset)}
                >
                  {preset}m
                </button>
              ))}
            </div>

            <input
              id="ss-break-minutes"
              type="number"
              min="0"
              max="120"
              className="field-input font-mono ss-break-input"
              value={form.breakMinutes}
              onChange={(e) => handleBreakChange(Number(e.target.value))}
              aria-label="Custom break minutes"
            />
          </div>
          {errors.breakMinutes && <span className="ss-error">{errors.breakMinutes}</span>}
        </section>

        <div className="ss-actions">
          {savedNotice && (
            <span className="badge badge-success">
              <Icon name="check" size={13} />
              Time settings saved
            </span>
          )}
          <button type="button" className="btn btn-secondary" onClick={handleReset}>
            Reset defaults
          </button>
          <button type="submit" className="btn btn-primary">
            <Icon name="check" size={15} />
            Save sleep &amp; break settings
          </button>
        </div>
      </form>
    </section>
  )
}
