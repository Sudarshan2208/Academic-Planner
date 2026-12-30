import { useState, useEffect, useCallback } from 'react';
import {
  DEFAULT_SLEEP_SETTINGS,
  SLEEP_STORAGE_KEY,
} from '../utils/sleepUtils';
import { supabase } from '../../../lib/supabase';

function mapRowToSleep(row) {
  return {
    weekday: {
      bedtime: typeof row.weekday_bedtime === 'string' ? row.weekday_bedtime.slice(0, 5) : DEFAULT_SLEEP_SETTINGS.weekday.bedtime,
      wakeTime: typeof row.weekday_wake_time === 'string' ? row.weekday_wake_time.slice(0, 5) : DEFAULT_SLEEP_SETTINGS.weekday.wakeTime,
    },
    weekend: {
      bedtime: typeof row.weekend_bedtime === 'string' ? row.weekend_bedtime.slice(0, 5) : DEFAULT_SLEEP_SETTINGS.weekend.bedtime,
      wakeTime: typeof row.weekend_wake_time === 'string' ? row.weekend_wake_time.slice(0, 5) : DEFAULT_SLEEP_SETTINGS.weekend.wakeTime,
    },
    breakMinutes: Number(row.break_minutes ?? DEFAULT_SLEEP_SETTINGS.breakMinutes),
  };
}

function mapSleepToRow(settings, userId) {
  return {
    user_id: userId,
    weekday_bedtime: settings.weekday.bedtime,
    weekday_wake_time: settings.weekday.wakeTime,
    weekend_bedtime: settings.weekend.bedtime,
    weekend_wake_time: settings.weekend.wakeTime,
    break_minutes: Number(settings.breakMinutes),
  };
}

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
    const localSleep = loadSleepSettingsFromStorage(userId);
    setSleepSettings(localSleep);
    if (!userId) return;

    let cancelled = false;
    async function syncFromSupabase() {
      const { data, error } = await supabase
        .from('sleep_settings')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();
      if (cancelled || error) return;

      if (data) {
        setSleepSettings(mapRowToSleep(data));
      } else {
        await supabase
          .from('sleep_settings')
          .upsert(mapSleepToRow(localSleep, userId), { onConflict: 'user_id' });
      }
    }
    syncFromSupabase();
    return () => {
      cancelled = true;
    };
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
    const normalized = {
      weekday: { ...nextSettings.weekday },
      weekend: { ...nextSettings.weekend },
      breakMinutes: Number(nextSettings.breakMinutes),
    };
    setSleepSettings(normalized);
    if (userId) {
      supabase
        .from('sleep_settings')
        .upsert(mapSleepToRow(normalized, userId), { onConflict: 'user_id' })
        .then(() => {});
    }
  }, [userId]);

  const resetSleepSettings = useCallback(() => {
    setSleepSettings(DEFAULT_SLEEP_SETTINGS);
    if (userId) {
      supabase
        .from('sleep_settings')
        .upsert(mapSleepToRow(DEFAULT_SLEEP_SETTINGS, userId), { onConflict: 'user_id' })
        .then(() => {});
    }
  }, [userId]);

  return {
    sleepSettings,
    updateSleepSettings,
    resetSleepSettings,
  };
}
