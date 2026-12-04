import { useCallback, useEffect, useState } from 'react';

/**
 * State that survives reloads. Reads are defensive: a corrupt or outdated
 * entry falls back to the provided sanitizer instead of crashing the app.
 */
export function useLocalStorageState<T>(
  key: string,
  initialValue: T,
  sanitize: (raw: unknown) => T,
) {
  const [value, setValue] = useState<T>(() => {
    try {
      const stored = window.localStorage.getItem(key);
      if (stored === null) return initialValue;
      return sanitize(JSON.parse(stored));
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      try {
        window.localStorage.setItem(key, JSON.stringify(value));
      } catch {
        // Storage can be full or disabled (private mode). Playback still works.
      }
    }, 180);

    return () => window.clearTimeout(timeout);
  }, [key, value]);

  const reset = useCallback(() => setValue(initialValue), [initialValue]);

  return [value, setValue, reset] as const;
}
