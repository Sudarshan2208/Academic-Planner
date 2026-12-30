import { useState, useEffect, useCallback } from 'react';
import {
  DEFAULT_SLEEP_SETTINGS,
  SLEEP_STORAGE_KEY,
} from '../utils/sleepUtils';

function getSleepKey(userId) {
  return userId ? `${SLEEP_STORAGE_KEY}:${userId}` : null;
}

function loadSleepSettingsFromStorage(userId) {
  try {
    const key = getSleepKey(userId);
    if (!key) return DEFAULT_SLEEP_SETTINGS;
    const raw = window.localStorage.getItem(key);
    if (!raw) return DEFAULT_SLEEP_SETTINGS;
    const parsed = JSON.parse(raw);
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
    };
  } catch {
    return DEFAULT_SLEEP_SETTINGS;
  }
}

/**
 * Manages sleep & break preferences in state and persists them to localStorage.
 */
export function useSleepSettings(userId) {
  const [sleepSettings, setSleepSettings] = useState(
    () => loadSleepSettingsFromStorage(userId)
  );

  useEffect(() => {
    setSleepSettings(loadSleepSettingsFromStorage(userId));
  }, [userId]);

  useEffect(() => {
    const key = getSleepKey(userId);
    if (!key) return;
    try {
      window.localStorage.setItem(
        key,
        JSON.stringify(sleepSettings)
      );
    } catch {
      // Ignore storage quota or private-browsing errors
    }
  }, [sleepSettings, userId]);

  const updateSleepSettings = useCallback((nextSettings) => {
    setSleepSettings({
      weekday: { ...nextSettings.weekday },
      weekend: { ...nextSettings.weekend },
      breakMinutes: Number(nextSettings.breakMinutes),
    });
  }, []);

  const resetSleepSettings = useCallback(() => {
    setSleepSettings(DEFAULT_SLEEP_SETTINGS);
  }, []);

  return {
    sleepSettings,
    updateSleepSettings,
    resetSleepSettings,
  };
}
