import { useMemo, useState } from 'react'
import { Icon } from '../../components/ui/Icon'
import { useSleepSettings } from './hooks/useSleepSettings'
import {
  calculateSleepDurationMinutes,
  formatDurationHoursMinutes,
  sessionConflictsWithSleep,
  validateSleepSettings,
} from './utils/sleepUtils'
import { parseTimeToMinutes } from '../study-planner/utils/sessionUtils'
import { formatHours } from '../../utils/taskAdapter'
import './sleepSettings.css'

const BREAK_PRESETS = [0, 5, 10, 15, 30]

function describeArc(cx, cy, r, startMin, endMin) {
  const startAngle = ((startMin / 1440) * 360 - 90) * (Math.PI / 180)
  let span = endMin - startMin
  if (span <= 0) span += 1440
  const endAngle = ((startMin + span) / 1440) * 360 * (Math.PI / 180) - Math.PI / 2
  const sx = cx + r * Math.cos(startAngle)
  const sy = cy + r * Math.sin(startAngle)
  const ex = cx + r * Math.cos(endAngle)
  const ey = cy + r * Math.sin(endAngle)
  const large = span > 720 ? 1 : 0
  return `M ${sx} ${sy} A ${r} ${r} 0 ${large} 1 ${ex} ${ey}`
}

function CircadianRing({ weekday, weekend }) {
  const wdBed = parseTimeToMinutes(weekday.bedtime)
  const wdWake = parseTimeToMinutes(weekday.wakeTime)
  const weBed = parseTimeToMinutes(weekend.bedtime)
  const weWake = parseTimeToMinutes(weekend.wakeTime)

  const wdPath =
    !Number.isNaN(wdBed) && !Number.isNaN(wdWake)
      ? describeArc(140, 140, 88, wdBed, wdWake)
      : ''
  const wePath =
    !Number.isNaN(weBed) && !Number.isNaN(weWake)
      ? describeArc(140, 140, 68, weBed, weWake)
      : ''

  const wdDur = calculateSleepDurationMinutes(weekday.bedtime, weekday.wakeTime)

  return (
    <div className="ss-ring-wrap">
      <svg viewBox="0 0 280 280" width="248" height="248" aria-label="24-hour circadian sleep ring">
        {/* Background 24h tracks */}
        <circle cx="140" cy="140" r="88" fill="none" stroke="var(--color-surface-inset)" strokeWidth="14" />
        <circle cx="140" cy="140" r="68" fill="none" stroke="var(--color-surface-inset)" strokeWidth="10" />

        {/* Protected Sleep Arcs */}
        {wdPath && (
          <path
            d={wdPath}
            fill="none"
            stroke="var(--color-sidebar)"
            strokeWidth="14"
            strokeLinecap="round"
          />
        )}
        {wePath && (
          <path
            d={wePath}
            fill="none"
            stroke="var(--color-primary)"
            strokeWidth="10"
            strokeLinecap="round"
            opacity="0.82"
          />
        )}

        {/* Hour tick labels placed generously outside the outer ring */}
        <text x="140" y="24" textAnchor="middle" className="ss-svg-label">00:00</text>
        <text x="256" y="144" textAnchor="middle" className="ss-svg-label">06:00</text>
        <text x="140" y="264" textAnchor="middle" className="ss-svg-label">12:00</text>
        <text x="24" y="144" textAnchor="middle" className="ss-svg-label">18:00</text>

        <text x="140" y="135" textAnchor="middle" className="ss-svg-value">
          {formatDurationHoursMinutes(wdDur)}
        </text>
        <text x="140" y="155" textAnchor="middle" className="ss-svg-caption">
          weekday rest
        </text>
      </svg>

      <div className="ss-ring-legend">
        <span><i style={{ background: 'var(--color-sidebar)' }} /> Weekday protected sleep</span>
        <span><i style={{ background: 'var(--color-primary)' }} /> Weekend protected sleep</span>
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

  const weekdayDuration = calculateSleepDurationMinutes(
    form.weekday.bedtime,
    form.weekday.wakeTime
  )
  const weekendDuration = calculateSleepDurationMinutes(
    form.weekend.bedtime,
    form.weekend.wakeTime
  )

  const impact = useMemo(() => {
    const wdAwake = Math.max(0, 1440 - (Number.isFinite(weekdayDuration) ? weekdayDuration : 0))
    const weAwake = Math.max(0, 1440 - (Number.isFinite(weekendDuration) ? weekendDuration : 0))
    const weeklyAwakeHours = (wdAwake * 5 + weAwake * 2) / 60
    const conflicts = sessions.filter((s) => sessionConflictsWithSleep(s, form))
    return { weeklyAwakeHours, conflicts }
  }, [weekdayDuration, weekendDuration, sessions, form])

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
    if (errors.breakMinutes) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next.breakMinutes
        return next
      })
    }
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
      weekend: { bedtime: '00:00', wakeTime: '08:30' },
      breakMinutes: 15,
    })
    setErrors({})
    setSavedNotice(true)
  }

  return (
    <section className="ss-container">
      <header className="page-header is-sleep">
        <div className="page-header-copy">
          <p className="eyebrow">Circadian boundaries</p>
          <h1>Sleep Settings</h1>
          <p>
            Define protected rest windows and recovery buffers. Both the Study Planner and Intelligent Workload Scheduler honor these constraints automatically.
          </p>
        </div>
      </header>

      <div className="ss-layout">
        <aside className="ss-preview-card folio-card">
          <div className="ss-preview-head">
            <p className="eyebrow">24-hour rhythm</p>
            <h2>Protected Rest Map</h2>
          </div>

          <CircadianRing weekday={form.weekday} weekend={form.weekend} />

          <div className="ss-impact-grid">
            <div>
              <span>Awake / week</span>
              <strong className="font-mono">{formatHours(impact.weeklyAwakeHours)}</strong>
            </div>
            <div>
              <span>Break buffer</span>
              <strong className="font-mono">{form.breakMinutes}m</strong>
            </div>
            <div className={impact.conflicts.length > 0 ? 'is-warn' : ''}>
              <span>Conflicts</span>
              <strong className="font-mono">{impact.conflicts.length}</strong>
            </div>
          </div>

          {impact.conflicts.length > 0 && (
            <div className="ss-conflict-note" role="status">
              <Icon name="alert" size={14} />
              <span>
                {impact.conflicts.length} existing study session
                {impact.conflicts.length === 1 ? ' overlaps' : 's overlap'} with these sleep hours.
              </span>
            </div>
          )}
        </aside>

        <form onSubmit={handleSubmit} className="ss-form" noValidate>
          <div className="ss-cards-grid">
            <section className="ss-card folio-card" aria-labelledby="ss-weekday-heading">
              <div className="ss-card-header">
                <div>
                  <h2 id="ss-weekday-heading">Weekday Schedule</h2>
                  <p className="ss-card-sub">Monday – Friday</p>
                </div>
                <span className="badge badge-primary font-mono">
                  {formatDurationHoursMinutes(weekdayDuration)}
                </span>
              </div>

              <div className="ss-field-row">
                <label className="field-label">
                  Bedtime
                  <input
                    id="ss-weekday-bedtime"
                    type="time"
                    className="field-input font-mono"
                    value={form.weekday.bedtime}
                    onChange={(e) => handleTimeChange('weekday', 'bedtime', e.target.value)}
                  />
                  {errors['weekday.bedtime'] && (
                    <span className="ss-error">{errors['weekday.bedtime']}</span>
                  )}
                </label>

                <label className="field-label">
                  Wake-up Time
                  <input
                    id="ss-weekday-wake"
                    type="time"
                    className="field-input font-mono"
                    value={form.weekday.wakeTime}
                    onChange={(e) => handleTimeChange('weekday', 'wakeTime', e.target.value)}
                  />
                  {errors['weekday.wakeTime'] && (
                    <span className="ss-error">{errors['weekday.wakeTime']}</span>
                  )}
                </label>
              </div>
              {errors['weekday.duration'] && (
                <span className="ss-error">{errors['weekday.duration']}</span>
              )}
            </section>

            <section className="ss-card folio-card" aria-labelledby="ss-weekend-heading">
              <div className="ss-card-header">
                <div>
                  <h2 id="ss-weekend-heading">Weekend Schedule</h2>
                  <p className="ss-card-sub">Saturday – Sunday</p>
                </div>
                <span className="badge badge-info font-mono">
                  {formatDurationHoursMinutes(weekendDuration)}
                </span>
              </div>

              <div className="ss-field-row">
                <label className="field-label">
                  Bedtime
                  <input
                    id="ss-weekend-bedtime"
                    type="time"
                    className="field-input font-mono"
                    value={form.weekend.bedtime}
                    onChange={(e) => handleTimeChange('weekend', 'bedtime', e.target.value)}
                  />
                  {errors['weekend.bedtime'] && (
                    <span className="ss-error">{errors['weekend.bedtime']}</span>
                  )}
                </label>

                <label className="field-label">
                  Wake-up Time
                  <input
                    id="ss-weekend-wake"
                    type="time"
                    className="field-input font-mono"
                    value={form.weekend.wakeTime}
                    onChange={(e) => handleTimeChange('weekend', 'wakeTime', e.target.value)}
                  />
                  {errors['weekend.wakeTime'] && (
                    <span className="ss-error">{errors['weekend.wakeTime']}</span>
                  )}
                </label>
              </div>
              {errors['weekend.duration'] && (
                <span className="ss-error">{errors['weekend.duration']}</span>
              )}
            </section>
          </div>

          <section className="ss-card folio-card" aria-labelledby="ss-break-heading">
            <div className="ss-card-header">
              <div>
                <h2 id="ss-break-heading">Recovery Break Buffer</h2>
                <p className="ss-card-sub">
                  Minimum breathing room preserved before and after proposed study sessions.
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
                Preferences saved
              </span>
            )}
            <button type="button" className="btn btn-secondary" onClick={handleReset}>
              Reset defaults
            </button>
            <button type="submit" className="btn btn-primary">
              <Icon name="check" size={15} />
              Save sleep settings
            </button>
          </div>
        </form>
      </div>
    </section>
  )
}
