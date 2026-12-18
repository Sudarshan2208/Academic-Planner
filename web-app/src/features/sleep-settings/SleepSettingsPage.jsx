import { useState, useEffect } from 'react';
import { useSleepSettings } from './hooks/useSleepSettings';
import {
  calculateSleepDurationMinutes,
  formatDurationHoursMinutes,
  validateSleepSettings,
} from './utils/sleepUtils';
import './sleepSettings.css';

const BREAK_PRESETS = [0, 5, 10, 15, 30];

export function SleepSettingsPage({ sleepState }) {
  const internalSleepState = useSleepSettings();
  const { sleepSettings, updateSleepSettings, resetSleepSettings } =
    sleepState || internalSleepState;

  const [form, setForm] = useState(sleepSettings);
  const [errors, setErrors] = useState({});
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setForm(sleepSettings);
  }, [sleepSettings]);

  const weekdayDuration = calculateSleepDurationMinutes(
    form.weekday.bedtime,
    form.weekday.wakeTime
  );
  const weekendDuration = calculateSleepDurationMinutes(
    form.weekend.bedtime,
    form.weekend.wakeTime
  );

  const handleTimeChange = (period, field, value) => {
    setSavedNotice(false);
    setForm((prev) => ({
      ...prev,
      [period]: {
        ...prev[period],
        [field]: value,
      },
    }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[`${period}.${field}`];
      delete next[`${period}.duration`];
      return next;
    });
  };

  const handleBreakChange = (value) => {
    setSavedNotice(false);
    setForm((prev) => ({ ...prev, breakMinutes: value }));
    if (errors.breakMinutes) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.breakMinutes;
        return next;
      });
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const validation = validateSleepSettings(form);
    if (!validation.valid) {
      setErrors(validation.errors);
      setSavedNotice(false);
      return;
    }
    updateSleepSettings(form);
    setErrors({});
    setSavedNotice(true);
  };

  const handleReset = () => {
    resetSleepSettings();
    setErrors({});
    setSavedNotice(true);
  };

  return (
    <main className="ss-container">
      <header className="ss-header">
        <div>
          <h1 className="ss-title">Sleep Settings</h1>
          <p className="ss-subtitle">
            Protect your sleep hours and set preferred breaks between study
            sessions.
          </p>
        </div>
      </header>

      <form onSubmit={handleSubmit} className="ss-form" noValidate>
        <div className="ss-grid">
          <section className="ss-card" aria-labelledby="ss-weekday-heading">
            <div className="ss-card-header">
              <h2 id="ss-weekday-heading">Weekday Schedule</h2>
              <span className="ss-duration-badge">
                {formatDurationHoursMinutes(weekdayDuration)}
              </span>
            </div>
            <p className="ss-card-sub">Monday – Friday</p>

            <div className="ss-field-row">
              <div className="ss-field">
                <label htmlFor="ss-weekday-bedtime">Bedtime</label>
                <input
                  id="ss-weekday-bedtime"
                  type="time"
                  value={form.weekday.bedtime}
                  onChange={(e) =>
                    handleTimeChange('weekday', 'bedtime', e.target.value)
                  }
                />
                {errors['weekday.bedtime'] && (
                  <span className="ss-error">{errors['weekday.bedtime']}</span>
                )}
              </div>

              <div className="ss-field">
                <label htmlFor="ss-weekday-wake">Wake-up Time</label>
                <input
                  id="ss-weekday-wake"
                  type="time"
                  value={form.weekday.wakeTime}
                  onChange={(e) =>
                    handleTimeChange('weekday', 'wakeTime', e.target.value)
                  }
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

          <section className="ss-card" aria-labelledby="ss-weekend-heading">
            <div className="ss-card-header">
              <h2 id="ss-weekend-heading">Weekend Schedule</h2>
              <span className="ss-duration-badge">
                {formatDurationHoursMinutes(weekendDuration)}
              </span>
            </div>
            <p className="ss-card-sub">Saturday – Sunday</p>

            <div className="ss-field-row">
              <div className="ss-field">
                <label htmlFor="ss-weekend-bedtime">Bedtime</label>
                <input
                  id="ss-weekend-bedtime"
                  type="time"
                  value={form.weekend.bedtime}
                  onChange={(e) =>
                    handleTimeChange('weekend', 'bedtime', e.target.value)
                  }
                />
                {errors['weekend.bedtime'] && (
                  <span className="ss-error">{errors['weekend.bedtime']}</span>
                )}
              </div>

              <div className="ss-field">
                <label htmlFor="ss-weekend-wake">Wake-up Time</label>
                <input
                  id="ss-weekend-wake"
                  type="time"
                  value={form.weekend.wakeTime}
                  onChange={(e) =>
                    handleTimeChange('weekend', 'wakeTime', e.target.value)
                  }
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

        <section className="ss-card" aria-labelledby="ss-break-heading">
          <h2 id="ss-break-heading" className="ss-section-title">
            Preferred Break Between Study Sessions
          </h2>
          <p className="ss-card-sub">
            Buffer time to rest between consecutive study blocks.
          </p>

          <div className="ss-break-row">
            <div className="ss-field ss-break-input">
              <label htmlFor="ss-break-minutes">Break (minutes)</label>
              <input
                id="ss-break-minutes"
                type="number"
                min={0}
                max={120}
                step={5}
                value={form.breakMinutes}
                onChange={(e) => handleBreakChange(e.target.value)}
              />
            </div>

            <div className="ss-presets" role="group" aria-label="Break presets">
              {BREAK_PRESETS.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  className={`ss-preset-btn ${
                    Number(form.breakMinutes) === mins ? 'is-active' : ''
                  }`}
                  onClick={() => handleBreakChange(mins)}
                >
                  {mins}m
                </button>
              ))}
            </div>
          </div>

          {errors.breakMinutes && (
            <span className="ss-error">{errors.breakMinutes}</span>
          )}
        </section>

        {savedNotice && (
          <div className="ss-success-banner" role="status">
            Sleep settings saved. Study Planner will protect these sleep hours.
          </div>
        )}

        <div className="ss-actions">
          <button
            type="button"
            className="ss-btn ss-btn-secondary"
            onClick={handleReset}
          >
            Reset to Defaults
          </button>
          <button type="submit" className="ss-btn ss-btn-primary">
            Save Sleep Settings
          </button>
        </div>
      </form>
    </main>
  );
}
