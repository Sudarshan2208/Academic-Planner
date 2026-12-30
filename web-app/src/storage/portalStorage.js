const PORTAL_STORAGE_KEY = 'academic-planner-portal-v2'
const NOTIF_PREFS_KEY = 'academic-planner-notif-prefs-v1'
const AUTH_ACCOUNTS_KEY = 'academic-planner-accounts-v1'

export const DEFAULT_NOTIFICATION_PREFS = {
  assignmentPublished: true,
  deadlineReminders: true,
  submissionUpdates: true,
  gradingFeedback: true,
  announcements: true,
  emailDigest: false,
}

/**
 * Clean empty schema matching the backend database tables.
 * Intentionally contains ZERO pre-filled or fabricated records —
 * all data is created or uploaded by the user or synced from Supabase.
 */
export function createEmptyPortalData() {
  return {
    departments: [],
    subjects: [],
    students: [],
    enrollments: [],
    assignments: [],
    submissions: [],
    announcements: [],
    notifications: [],
    inviteCodes: [],
  }
}

export function loadPortalData() {
  try {
    const raw = localStorage.getItem(PORTAL_STORAGE_KEY)
    if (!raw) return createEmptyPortalData()
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return createEmptyPortalData()
    return {
      ...createEmptyPortalData(),
      ...parsed,
    }
  } catch {
    return createEmptyPortalData()
  }
}

export function savePortalData(data) {
  try {
    localStorage.setItem(PORTAL_STORAGE_KEY, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}

export function loadNotificationPrefs() {
  try {
    const raw = localStorage.getItem(NOTIF_PREFS_KEY)
    if (!raw) return DEFAULT_NOTIFICATION_PREFS
    return { ...DEFAULT_NOTIFICATION_PREFS, ...JSON.parse(raw) }
  } catch {
    return DEFAULT_NOTIFICATION_PREFS
  }
}

export function saveNotificationPrefs(prefs) {
  try {
    localStorage.setItem(NOTIF_PREFS_KEY, JSON.stringify(prefs))
    return true
  } catch {
    return false
  }
}

/**
 * Generates an institutional join code formatted as AP-<PREFIX>-<XXXX>.
 * Final production generation and verification belong in the backend API.
 */
export function normalizeInviteCode(input = '') {
  return String(input || '')
    .trim()
    .toUpperCase()
    .replace(/[\u2010-\u2015\u2212]/g, '-')
    .replace(/\s+/g, '')
}

export function generateInviteCode(prefix = 'GEN') {
  const cleanPrefix =
    String(prefix || 'GEN')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 4) || 'GEN'
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let token = ''
  for (let i = 0; i < 4; i += 1) {
    token += alphabet[Math.floor(Math.random() * alphabet.length)]
  }
  return `AP-${cleanPrefix}-${token}`
}

/**
 * Client-side account registry for previewing role-based signup/login
 * until Supabase Auth is attached. Starts completely empty.
 */
export function loadLocalAccounts() {
  try {
    const raw = localStorage.getItem(AUTH_ACCOUNTS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveLocalAccounts(accounts) {
  try {
    localStorage.setItem(AUTH_ACCOUNTS_KEY, JSON.stringify(accounts))
    return true
  } catch {
    return false
  }
}
