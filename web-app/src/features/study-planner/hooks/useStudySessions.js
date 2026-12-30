import { useState, useEffect, useCallback } from 'react';
import { STORAGE_KEY } from '../utils/sessionUtils';

function getSessionsKey(userId) {
  return userId ? `${STORAGE_KEY}:${userId}` : null
}

function loadSessionsFromStorage(userId) {
  try {
    const key = getSessionsKey(userId)
    if (!key) return []
    const raw = window.localStorage.getItem(key);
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
export function useStudySessions(userId) {
  const [sessions, setSessions] = useState(() => loadSessionsFromStorage(userId));

  useEffect(() => {
    setSessions(loadSessionsFromStorage(userId));
  }, [userId]);

  useEffect(() => {
    const key = getSessionsKey(userId);
    if (!key) return;
    try {
      window.localStorage.setItem(key, JSON.stringify(sessions));
    } catch {
      // Ignore storage quota or private-browsing errors
    }
  }, [sessions, userId]);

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
