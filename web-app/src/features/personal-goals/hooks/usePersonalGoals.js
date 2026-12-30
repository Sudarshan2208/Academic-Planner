import { useState, useEffect, useCallback } from 'react';
import { GOALS_STORAGE_KEY } from '../utils/goalUtils';
import { supabase } from '../../../lib/supabase';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function mapRowToGoal(row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description || '',
    weeklyTargetHours: Number(row.weekly_target_hours),
    targetDate: row.target_date || '',
    priority: row.priority || 'medium',
    completed: Boolean(row.completed),
    archived: Boolean(row.archived),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapGoalToRow(goal, userId) {
  return {
    id: UUID_RE.test(goal.id) ? goal.id : undefined,
    user_id: userId,
    title: goal.title,
    description: goal.description || '',
    weekly_target_hours: Number(goal.weeklyTargetHours) || 0,
    target_date: goal.targetDate || null,
    priority: goal.priority || 'medium',
    completed: Boolean(goal.completed),
    archived: Boolean(goal.archived),
  };
}

function getGoalsKey(userId) {
  return userId ? `${GOALS_STORAGE_KEY}:${userId}` : null;
}

function loadGoalsFromStorage(userId) {
  try {
    const key = getGoalsKey(userId);
    if (!key) return [];
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function generateGoalId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `goal_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Manages personal goals in state and persists them to localStorage.
 */
export function usePersonalGoals(userId) {
  const [goals, setGoals] = useState(() => loadGoalsFromStorage(userId));

  useEffect(() => {
    const localGoals = loadGoalsFromStorage(userId);
    setGoals(localGoals);
    if (!userId) return;

    let cancelled = false;
    async function syncFromSupabase() {
      const { data, error } = await supabase
        .from('personal_goals')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: true });
      if (cancelled || error) return;

      if (data && data.length > 0) {
        setGoals(data.map(mapRowToGoal));
      } else if (localGoals.length > 0) {
        const rows = localGoals.map((g) => mapGoalToRow(g, userId));
        const { data: inserted } = await supabase
          .from('personal_goals')
          .insert(rows)
          .select('*');
        if (!cancelled && inserted && inserted.length > 0) {
          setGoals(inserted.map(mapRowToGoal));
        }
      }
    }
    syncFromSupabase();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  useEffect(() => {
    const key = getGoalsKey(userId);
    if (!key) return;
    try {
      window.localStorage.setItem(key, JSON.stringify(goals));
    } catch {
      // Ignore storage quota or private-browsing errors
    }
  }, [goals, userId]);

  const addGoal = useCallback((data) => {
    const newGoal = {
      id: generateGoalId(),
      title: data.title.trim(),
      description: (data.description || '').trim(),
      weeklyTargetHours: Number(data.weeklyTargetHours),
      targetDate: data.targetDate || '',
      priority: data.priority || 'medium',
      completed: false,
      archived: false,
      createdAt: new Date().toISOString(),
    };
    setGoals((prev) => [...prev, newGoal]);
    if (userId) {
      supabase.from('personal_goals').insert(mapGoalToRow(newGoal, userId)).then(() => {});
    }
    return newGoal;
  }, [userId]);

  const updateGoal = useCallback((id, data) => {
    const updatedFields = {
      title: data.title.trim(),
      description: (data.description || '').trim(),
      weeklyTargetHours: Number(data.weeklyTargetHours),
      targetDate: data.targetDate || '',
      priority: data.priority || 'medium',
      updatedAt: new Date().toISOString(),
    };
    setGoals((prev) =>
      prev.map((goal) =>
        goal.id === id ? { ...goal, ...updatedFields } : goal
      )
    );
    if (userId && UUID_RE.test(id)) {
      supabase
        .from('personal_goals')
        .update({
          title: updatedFields.title,
          description: updatedFields.description,
          weekly_target_hours: updatedFields.weeklyTargetHours,
          target_date: updatedFields.targetDate || null,
          priority: updatedFields.priority,
        })
        .eq('id', id)
        .eq('user_id', userId)
        .then(() => {});
    }
  }, [userId]);

  const deleteGoal = useCallback((id) => {
    setGoals((prev) => prev.filter((goal) => goal.id !== id));
    if (userId && UUID_RE.test(id)) {
      supabase.from('personal_goals').delete().eq('id', id).eq('user_id', userId).then(() => {});
    }
  }, [userId]);

  const toggleCompleteGoal = useCallback((id) => {
    setGoals((prev) =>
      prev.map((goal) => {
        if (goal.id !== id) return goal;
        const nextCompleted = !goal.completed;
        if (userId && UUID_RE.test(id)) {
          supabase
            .from('personal_goals')
            .update({ completed: nextCompleted })
            .eq('id', id)
            .eq('user_id', userId)
            .then(() => {});
        }
        return {
          ...goal,
          completed: nextCompleted,
          updatedAt: new Date().toISOString(),
        };
      })
    );
  }, [userId]);

  const toggleArchiveGoal = useCallback((id) => {
    setGoals((prev) =>
      prev.map((goal) => {
        if (goal.id !== id) return goal;
        const nextArchived = !goal.archived;
        if (userId && UUID_RE.test(id)) {
          supabase
            .from('personal_goals')
            .update({ archived: nextArchived })
            .eq('id', id)
            .eq('user_id', userId)
            .then(() => {});
        }
        return {
          ...goal,
          archived: nextArchived,
          updatedAt: new Date().toISOString(),
        };
      })
    );
  }, [userId]);

  return {
    goals,
    addGoal,
    updateGoal,
    deleteGoal,
    toggleCompleteGoal,
    toggleArchiveGoal,
  };
}
