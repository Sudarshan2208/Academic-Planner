import { useState, useEffect, useCallback } from 'react';
import { STORAGE_KEY } from '../utils/sessionUtils';
import { supabase } from '../../../lib/supabase';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function mapRowToSession(row) {
  return {
    id: row.id,
    title: row.title,
    date: row.date,
    startTime: typeof row.start_time === 'string' ? row.start_time.slice(0, 5) : row.start_time,
    durationMinutes: Number(row.duration_minutes),
    linkedTaskId: row.linked_assignment_id || '',
    linkedGoalId: row.linked_goal_id || '',
    completed: Boolean(row.completed),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapSessionToRow(session, userId) {
  return {
    id: UUID_RE.test(session.id) ? session.id : undefined,
    user_id: userId,
    title: session.title,
    date: session.date,
    start_time: session.startTime,
    duration_minutes: Number(session.durationMinutes),
    linked_assignment_id: UUID_RE.test(session.linkedTaskId) ? session.linkedTaskId : null,
    linked_goal_id: UUID_RE.test(session.linkedGoalId) ? session.linkedGoalId : null,
    completed: Boolean(session.completed),
  };
}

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
    const localSessions = loadSessionsFromStorage(userId);
    setSessions(localSessions);
    if (!userId) return;

    let cancelled = false;
    async function syncFromSupabase() {
      const { data, error } = await supabase
        .from('study_sessions')
        .select('*')
        .eq('user_id', userId)
        .order('date', { ascending: true });
      if (cancelled || error) return;

      if (data && data.length > 0) {
        setSessions(data.map(mapRowToSession));
      } else if (localSessions.length > 0) {
        const rows = localSessions.map((s) => mapSessionToRow(s, userId));
        const { data: inserted } = await supabase
          .from('study_sessions')
          .insert(rows)
          .select('*');
        if (!cancelled && inserted && inserted.length > 0) {
          setSessions(inserted.map(mapRowToSession));
        }
      }
    }
    syncFromSupabase();
    return () => {
      cancelled = true;
    };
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
    if (userId) {
      supabase.from('study_sessions').insert(mapSessionToRow(newSession, userId)).then(() => {});
    }
    return newSession;
  }, [userId]);

  const updateSession = useCallback((id, data) => {
    const updatedFields = {
      title: data.title.trim(),
      date: data.date,
      startTime: data.startTime,
      durationMinutes: Number(data.durationMinutes),
      linkedTaskId: data.linkedTaskId || '',
      linkedGoalId: data.linkedGoalId || '',
      updatedAt: new Date().toISOString(),
    };
    setSessions((prev) =>
      prev.map((session) =>
        session.id === id ? { ...session, ...updatedFields } : session
      )
    );
    if (userId && UUID_RE.test(id)) {
      supabase
        .from('study_sessions')
        .update({
          title: updatedFields.title,
          date: updatedFields.date,
          start_time: updatedFields.startTime,
          duration_minutes: updatedFields.durationMinutes,
          linked_assignment_id: UUID_RE.test(updatedFields.linkedTaskId) ? updatedFields.linkedTaskId : null,
          linked_goal_id: UUID_RE.test(updatedFields.linkedGoalId) ? updatedFields.linkedGoalId : null,
        })
        .eq('id', id)
        .eq('user_id', userId)
        .then(() => {});
    }
  }, [userId]);

  const deleteSession = useCallback((id) => {
    setSessions((prev) => prev.filter((session) => session.id !== id));
    if (userId && UUID_RE.test(id)) {
      supabase.from('study_sessions').delete().eq('id', id).eq('user_id', userId).then(() => {});
    }
  }, [userId]);

  const toggleCompleteSession = useCallback((id) => {
    setSessions((prev) =>
      prev.map((session) => {
        if (session.id !== id) return session;
        const nextCompleted = !session.completed;
        if (userId && UUID_RE.test(id)) {
          supabase
            .from('study_sessions')
            .update({ completed: nextCompleted })
            .eq('id', id)
            .eq('user_id', userId)
            .then(() => {});
        }
        return {
          ...session,
          completed: nextCompleted,
          updatedAt: new Date().toISOString(),
        };
      })
    );
  }, [userId]);

  return {
    sessions,
    addSession,
    updateSession,
    deleteSession,
    toggleCompleteSession,
  };
}
