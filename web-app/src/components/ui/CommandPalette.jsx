import { useEffect, useMemo, useState } from 'react'
import { Icon } from './Icon'
import './ui.css'

export function CommandPalette({
  open,
  role = 'student',
  isIndependent = false,
  onClose,
  onNavigate,
  onOpenScheduler,
  tasks = [],
  assignments = [],
}) {
  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)

  const items = useMemo(() => {
    const base =
      role === 'admin'
        ? [
            { id: 'nav-admin', group: 'Navigate', title: 'Admin Console', sub: 'Subject slots, invite codes & submission tracker', icon: 'shield', action: () => onNavigate('Admin Portal') },
            { id: 'nav-insights', group: 'Navigate', title: 'Cohort Workload', sub: 'See stacked student deadlines & heavy days', icon: 'insights', action: () => onNavigate('Workload insights') },
          ]
        : [
            { id: 'nav-overview', group: 'Navigate', title: 'Overview', sub: 'Academic summary & upcoming schedule', icon: 'overview', action: () => onNavigate('Overview') },
            { id: 'nav-work', group: 'Navigate', title: 'Academic Work', sub: 'Tasks, labs, tests & projects', icon: 'work', action: () => onNavigate('Academic Work') },
            ...(!isIndependent
              ? [{ id: 'nav-course', group: 'Navigate', title: 'Coursework', sub: 'Published assignments, submissions & grades', icon: 'coursework', action: () => onNavigate('Coursework') }]
              : []),
            { id: 'nav-planner', group: 'Navigate', title: 'Study Planner', sub: 'Weekly & daily calendar with sleep protection', icon: 'calendar', action: () => onNavigate('Study planner') },
            { id: 'nav-goals', group: 'Navigate', title: 'Personal Goals', sub: 'Skill targets and weekly logged progress', icon: 'goals', action: () => onNavigate('Personal goals') },
            { id: 'nav-insights', group: 'Navigate', title: 'Workload Insights', sub: 'Capacity analytics & overloaded days', icon: 'insights', action: () => onNavigate('Workload insights') },
            { id: 'nav-sleep', group: 'Navigate', title: 'Time & Commitments', sub: 'Fixed classes, daily commitments & sleep hours', icon: 'clock', action: () => onNavigate('Sleep Settings') },
            { id: 'nav-profile', group: 'Navigate', title: 'Profile', sub: 'Personal and academic details', icon: 'user', action: () => onNavigate('Student Profile') },
            { id: 'act-sched', group: 'Actions', title: 'Run Smart Workload Scheduler', sub: 'Suggest conflict-free study sessions before deadlines', icon: 'sparkles', action: () => onOpenScheduler?.(null) },
          ]

    const taskItems =
      role === 'student'
        ? tasks.slice(0, 6).map((t) => ({
            id: `task-${t.id}`,
            group: 'Tasks',
            title: t.title,
            sub: `${t.subject} · Due ${t.deadline || 'No date'}`,
            icon: 'work',
            action: () => onOpenScheduler?.(t),
          }))
        : []

    const assignItems = assignments
      .filter((a) => a.is_published && !a.is_archived)
      .slice(0, 5)
      .map((a) => ({
        id: `asg-${a.id}`,
        group: 'Assignments',
        title: a.title,
        sub: `${a.subjects?.code || 'COURSE'}`,
        icon: 'coursework',
        action: () => onNavigate(role === 'admin' ? 'Admin Portal' : 'Coursework'),
      }))

    const all = [...base, ...taskItems, ...assignItems]
    const q = query.trim().toLowerCase()
    if (!q) return all
    return all.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.sub.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q)
    )
  }, [query, role, isIndependent, tasks, assignments, onNavigate, onOpenScheduler])

  useEffect(() => {
    if (!open) return
    function onKey(e) {
      if (e.key === 'Escape') onClose?.()
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSelectedIndex((prev) => (items.length ? (prev + 1) % items.length : 0))
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSelectedIndex((prev) => (items.length ? (prev - 1 + items.length) % items.length : 0))
      }
      if (e.key === 'Enter' && items[selectedIndex]) {
        e.preventDefault()
        items[selectedIndex].action()
        onClose?.()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, items, selectedIndex, onClose])

  if (!open) return null

  const groups = []
  const map = new Map()
  items.forEach((item, idx) => {
    if (!map.has(item.group)) {
      const arr = []
      map.set(item.group, arr)
      groups.push([item.group, arr])
    }
    map.get(item.group).push({ item, idx })
  })

  return (
    <div
      className="overlay-backdrop cmd-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Quick command palette"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.()
      }}
    >
      <div className="cmd-panel">
        <div className="cmd-input-row">
          <Icon name="search" size={17} />
          <input
            autoFocus
            className="cmd-input"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setSelectedIndex(0)
            }}
            placeholder="Jump to a page, task, or action…"
          />
          <span className="cmd-kbd">ESC</span>
        </div>

        <div className="cmd-list">
          {items.length === 0 ? (
            <div className="cmd-empty">No matches for “{query}”.</div>
          ) : (
            groups.map(([group, entries]) => (
              <div key={group}>
                <div className="cmd-group-label">{group}</div>
                {entries.map(({ item, idx }) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`cmd-item ${idx === selectedIndex ? 'is-selected' : ''}`}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    onClick={() => {
                      item.action()
                      onClose?.()
                    }}
                  >
                    <Icon name={item.icon} size={15} />
                    <span className="cmd-item-text">
                      <span className="cmd-item-title">{item.title}</span>
                      <span className="cmd-item-sub">{item.sub}</span>
                    </span>
                    <Icon name="chevronRight" size={13} />
                  </button>
                ))}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
