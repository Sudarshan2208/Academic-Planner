import { useState, useEffect, useCallback } from 'react';
import { GOALS_STORAGE_KEY } from '../utils/goalUtils';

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
    setGoals(loadGoalsFromStorage(userId));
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
    return newGoal;
  }, []);

  const updateGoal = useCallback((id, data) => {
    setGoals((prev) =>
      prev.map((goal) =>
        goal.id === id
          ? {
              ...goal,
              title: data.title.trim(),
              description: (data.description || '').trim(),
              weeklyTargetHours: Number(data.weeklyTargetHours),
              targetDate: data.targetDate || '',
              priority: data.priority || 'medium',
              updatedAt: new Date().toISOString(),
            }
          : goal
      )
    );
  }, []);

  const deleteGoal = useCallback((id) => {
    setGoals((prev) => prev.filter((goal) => goal.id !== id));
  }, []);

  const toggleCompleteGoal = useCallback((id) => {
    setGoals((prev) =>
      prev.map((goal) =>
        goal.id === id
          ? {
              ...goal,
              completed: !goal.completed,
              updatedAt: new Date().toISOString(),
            }
          : goal
      )
    );
  }, []);

  const toggleArchiveGoal = useCallback((id) => {
    setGoals((prev) =>
      prev.map((goal) =>
        goal.id === id
          ? {
              ...goal,
              archived: !goal.archived,
              updatedAt: new Date().toISOString(),
            }
          : goal
      )
    );
  }, []);

  return {
    goals,
    addGoal,
    updateGoal,
    deleteGoal,
    toggleCompleteGoal,
    toggleArchiveGoal,
  };
}
