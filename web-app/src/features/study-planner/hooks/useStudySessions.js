import { useState, useEffect, useCallback } from 'react';
import { STORAGE_KEY } from '../utils/sessionUtils';

function loadSessionsFromStorage() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function generateId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `session_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Manages study sessions in state and persists them to localStorage.
 */
export function useStudySessions() {
  const [sessions, setSessions] = useState(loadSessionsFromStorage);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
    } catch {
      // Ignore storage quota or private-browsing errors
    }
  }, [sessions]);

  const addSession = useCallback((data) => {
    const newSession = {
      id: generateId(),
      title: data.title.trim(),
      date: data.date,
      startTime: data.startTime,
      durationMinutes: Number(data.durationMinutes),
      linkedTaskId: data.linkedTaskId || '',
      linkedGoalId: data.linkedGoalId || '',
      completed: false,
      createdAt: new Date().toISOString(),
    };
    setSessions((prev) => [...prev, newSession]);
    return newSession;
  }, []);

  const updateSession = useCallback((id, data) => {
    setSessions((prev) =>
      prev.map((session) =>
        session.id === id
          ? {
              ...session,
              title: data.title.trim(),
              date: data.date,
              startTime: data.startTime,
              durationMinutes: Number(data.durationMinutes),
              linkedTaskId: data.linkedTaskId || '',
              linkedGoalId: data.linkedGoalId || '',
              updatedAt: new Date().toISOString(),
            }
          : session
      )
    );
  }, []);

  const deleteSession = useCallback((id) => {
    setSessions((prev) => prev.filter((session) => session.id !== id));
  }, []);

  const toggleCompleteSession = useCallback((id) => {
    setSessions((prev) =>
      prev.map((session) =>
        session.id === id
          ? {
              ...session,
              completed: !session.completed,
              updatedAt: new Date().toISOString(),
            }
          : session
      )
    );
  }, []);

  return {
    sessions,
    addSession,
    updateSession,
    deleteSession,
    toggleCompleteSession,
  };
}
