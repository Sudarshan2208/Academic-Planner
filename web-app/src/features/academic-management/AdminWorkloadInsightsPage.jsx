import { useMemo, useState } from 'react'
import { Icon } from '../../components/ui/Icon'
import {
  addDaysISO,
  formatDeadlineLabel,
  formatHours,
  toISODate,
} from '../../utils/taskAdapter'
import './adminWorkload.css'

const COLLISION_HOURS_THRESHOLD = 4

export function AdminWorkloadInsightsPage({
  portalData,
  onNavigateToSlots,
}) {
  const [todayISO] = useState(() => toISODate(new Date()))

  const {
    totalHours14d,
    dueCount14d,
    collisionDays,
    dayRows,
    subjectRows,
    maxDayHours,
    maxSubjHours,
  } = useMemo(() => {
    const endISO = addDaysISO(todayISO, 13)
    const published = (portalData.assignments || []).filter(
      (a) => a.is_published && !a.is_archived
    )
    const studentsCount = (portalData.students || []).length

    const upcoming = published.filter((a) => {
      const d = (a.due_at || '').slice(0, 10)
      return d && d >= todayISO && d <= endISO
    })

    const totalHrs = upcoming.reduce(
      (sum, a) => sum + (Number(a.estimated_effort_minutes) || 0) / 60,
      0
    )

    const days = Array.from({ length: 14 }, (_, idx) => {
      const iso = addDaysISO(todayISO, idx)
      const items = upcoming.filter((a) => (a.due_at || '').slice(0, 10) === iso)
      const hours = items.reduce(
        (sum, a) => sum + (Number(a.estimated_effort_minutes) || 0) / 60,
        0
      )
      const d = new Date(`${iso}T00:00:00`)
      return {
        iso,
        shortDay: idx === 0 ? 'Today' : d.toLocaleDateString(undefined, { weekday: 'short' }),
        dateLabel: d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }),
        items,
        hours: Math.round(hours * 10) / 10,
        isCollision: items.length >= 2 || hours > COLLISION_HOURS_THRESHOLD,
      }
    })

    const collisions = days.filter((d) => d.isCollision)
    const peakDay = Math.max(4, ...days.map((d) => d.hours))

    const bySubject = (portalData.subjects || []).map((subj) => {
      const subjPub = published.filter((a) => a.subject_id === subj.id)
      const hours = subjPub.reduce(
        (sum, a) => sum + (Number(a.estimated_effort_minutes) || 0) / 60,
        0
      )
      const ids = new Set(subjPub.map((a) => a.id))
      const expected = studentsCount * subjPub.length
      const submitted = (portalData.submissions || []).filter((s) =>
        ids.has(s.assignment_id)
      ).length
      const submitRate = expected > 0 ? Math.min(100, Math.round((submitted / expected) * 100)) : 0
      return {
        id: subj.id,
        code: subj.code,
        name: subj.name,
        count: subjPub.length,
        hours: Math.round(hours * 10) / 10,
        submitRate,
        expected,
      }
    })

    bySubject.sort((a, b) => b.hours - a.hours)
    const peakSubj = Math.max(2, ...bySubject.map((s) => s.hours))

    return {
      totalHours14d: Math.round(totalHrs * 10) / 10,
      dueCount14d: upcoming.length,
      collisionDays: collisions,
      dayRows: days,
      subjectRows: bySubject,
      maxDayHours: peakDay,
      maxSubjHours: peakSubj,
    }
  }, [portalData, todayISO])

  const busyDays = dayRows.filter((d) => d.items.length > 0)

  return (
    <section className="aw-cohort-page">
      <header className="page-header is-insights">
        <div className="page-header-copy">
          <p className="eyebrow">Faculty planning check</p>
          <h1>Cohort Workload</h1>
          <p>
            See how much assignment effort is stacked on students over the next 14 days so deadlines don&apos;t collide.
          </p>
        </div>
        <div className="page-header-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={onNavigateToSlots}
          >
            <Icon name="coursework" size={14} />
            Open Subject Slots
          </button>
        </div>
      </header>

      {/* ONLY 3 CLEAN SUMMARY METRICS */}
      <div className="cw-kpi-row">
        <article className="cw-kpi">
          <span>Student Effort (Next 14d)</span>
          <strong className="font-mono">{formatHours(totalHours14d)}</strong>
          <small>Combined estimated effort assigned</small>
        </article>
        <article className="cw-kpi">
          <span>Works Due (Next 14d)</span>
          <strong className="font-mono">{dueCount14d}</strong>
          <small>Published across all subject slots</small>
        </article>
        <article className={`cw-kpi ${collisionDays.length > 0 ? 'is-alert' : 'is-ok'}`}>
          <span>Heavy / Collision Days</span>
          <strong className="font-mono">{collisionDays.length}</strong>
          <small>Days with 2+ deadlines or &gt;4h effort</small>
        </article>
      </div>

      {/* CLEAN 2-PANEL VIEW */}
      <div className="cw-main-grid">
        {/* LEFT: 14-DAY DEADLINE LOAD */}
        <section className="cw-card folio-card">
          <div className="cw-card-head">
            <div>
              <h2>Next 14 Days</h2>
              <p>Highlight dates where multiple works overlap.</p>
            </div>
            {collisionDays.length > 0 && (
              <span className="badge badge-danger">
                {collisionDays.length} overlap{collisionDays.length === 1 ? '' : 's'}
              </span>
            )}
          </div>

          {busyDays.length === 0 ? (
            <div className="panel-empty-box">
              <p>No published work is due in the next 14 days.</p>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={onNavigateToSlots}
              >
                Publish work in a subject slot
              </button>
            </div>
          ) : (
            <div className="cw-day-list">
              {busyDays.map((day) => (
                <div
                  key={day.iso}
                  className={`cw-day-row ${day.isCollision ? 'is-collision' : ''}`}
                >
                  <div className="cw-day-date">
                    <strong>{day.shortDay}</strong>
                    <span className="font-mono">{day.dateLabel}</span>
                  </div>

                  <div className="cw-day-bar-area">
                    <div className="cw-day-bar-track">
                      <div
                        className="cw-day-bar-fill"
                        style={{ width: `${Math.min(100, (day.hours / maxDayHours) * 100)}%` }}
                      />
                    </div>
                    <div className="cw-day-titles">
                      {day.items.map((item) => (
                        <span key={item.id} className="badge font-mono">
                          {item.subjects?.code || 'SUB'} · {item.title}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="cw-day-right">
                    <strong className="font-mono">{formatHours(day.hours)}</strong>
                    <span className={`badge ${day.isCollision ? 'badge-danger' : 'badge-success'}`}>
                      {day.isCollision ? 'Heavy' : formatDeadlineLabel(day.iso)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* RIGHT: LOAD BY SUBJECT SLOT */}
        <section className="cw-card folio-card">
          <div className="cw-card-head">
            <div>
              <h2>By Subject Slot</h2>
              <p>Assigned hours vs. submission progress.</p>
            </div>
          </div>

          {subjectRows.length === 0 ? (
            <div className="panel-empty-box">
              <p>No subject slots created yet.</p>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={onNavigateToSlots}
              >
                Create subject slot
              </button>
            </div>
          ) : (
            <div className="cw-subj-list">
              {subjectRows.map((row) => (
                <div className="cw-subj-item" key={row.id}>
                  <div className="cw-subj-top">
                    <div>
                      <span className="subject-card-code">{row.code}</span>
                      <strong>{row.name}</strong>
                    </div>
                    <span className="font-mono cw-subj-hrs">
                      {formatHours(row.hours)}
                    </span>
                  </div>
                  <div className="cw-subj-track">
                    <div
                      style={{ width: `${Math.min(100, (row.hours / maxSubjHours) * 100)}%` }}
                    />
                  </div>
                  <div className="cw-subj-foot font-mono">
                    <span>{row.count} published</span>
                    <span>
                      {row.expected > 0 ? `${row.submitRate}% submitted` : 'No students yet'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </section>
  )
}
