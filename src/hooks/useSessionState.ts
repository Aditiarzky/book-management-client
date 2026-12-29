import { useEffect, useState } from "react";

/** useState yang bertahan saat halaman di-refresh (per tab browser). */
export function useSessionState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = sessionStorage.getItem(key);
      return saved === null ? initial : (JSON.parse(saved) as T);
    } catch { return initial; }
  });
  useEffect(() => {
    try { sessionStorage.setItem(key, JSON.stringify(value)); } catch { /* diabaikan */ }
  }, [key, value]);
  return [value, setValue] as const;
}
