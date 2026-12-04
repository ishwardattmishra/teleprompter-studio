import { useState, useEffect, useCallback } from 'react';

/**
 * Persists state cleanly in localStorage with safe JSON fallback.
 * When `persist` is false (Ephemeral/Incognito mode), keeps state strictly in memory.
 */
export function useLocalStorage<T>(
  key: string,
  initialValue: T,
  persist: boolean = true,
): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      const item = window.localStorage.getItem(key);
      if (item === null) return initialValue;
      return JSON.parse(item) as T;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    if (!persist) return;
    try {
      window.localStorage.setItem(key, JSON.stringify(storedValue));
    } catch {
      // Ignore quota / privacy mode errors
    }
  }, [key, storedValue, persist]);

  const setValue: React.Dispatch<React.SetStateAction<T>> = useCallback((value) => {
    setStoredValue((prev) => (value instanceof Function ? value(prev) : value));
  }, []);

  return [storedValue, setValue];
}
