import { useState, useEffect, useCallback } from 'react'
import {
  DEFAULT_SLEEP_SETTINGS,
  SLEEP_STORAGE_KEY,
} from '../utils/sleepUtils'

function loadSleepSettingsFromStorage() {
  try {
    const raw = window.localStorage.getItem(SLEEP_STORAGE_KEY)
    if (!raw) return DEFAULT_SLEEP_SETTINGS
    const parsed = JSON.parse(raw)
    return {
      weekday: {
        bedtime:
          parsed?.weekday?.bedtime ?? DEFAULT_SLEEP_SETTINGS.weekday.bedtime,
        wakeTime:
          parsed?.weekday?.wakeTime ?? DEFAULT_SLEEP_SETTINGS.weekday.wakeTime,
      },
      weekend: {
        bedtime:
          parsed?.weekend?.bedtime ?? DEFAULT_SLEEP_SETTINGS.weekend.bedtime,
        wakeTime:
          parsed?.weekend?.wakeTime ?? DEFAULT_SLEEP_SETTINGS.weekend.wakeTime,
      },
      breakMinutes:
        parsed?.breakMinutes ?? DEFAULT_SLEEP_SETTINGS.breakMinutes,
      blockedBlocks: Array.isArray(parsed?.blockedBlocks)
        ? parsed.blockedBlocks
        : [],
    }
  } catch {
    return DEFAULT_SLEEP_SETTINGS
  }
}

/**
 * Manages sleep, break preferences, and recurring daily irremovable commitments
 * (class hours, commute, labs, etc.) in state and localStorage.
 */
export function useSleepSettings() {
  const [sleepSettings, setSleepSettings] = useState(
    loadSleepSettingsFromStorage
  )

  useEffect(() => {
    try {
      window.localStorage.setItem(
        SLEEP_STORAGE_KEY,
        JSON.stringify(sleepSettings)
      )
    } catch {
      // Ignore storage quota errors
    }
  }, [sleepSettings])

  const updateSleepSettings = useCallback((nextSettings) => {
    setSleepSettings((prev) => ({
      weekday: { ...(nextSettings.weekday ?? prev.weekday) },
      weekend: { ...(nextSettings.weekend ?? prev.weekend) },
      breakMinutes: Number(nextSettings.breakMinutes ?? prev.breakMinutes),
      blockedBlocks: Array.isArray(nextSettings.blockedBlocks)
        ? nextSettings.blockedBlocks
        : prev.blockedBlocks || [],
    }))
  }, [])

  const resetSleepSettings = useCallback(() => {
    setSleepSettings(DEFAULT_SLEEP_SETTINGS)
  }, [])

  return {
    sleepSettings,
    updateSleepSettings,
    resetSleepSettings,
  }
}
