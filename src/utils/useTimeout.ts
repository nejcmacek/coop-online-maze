import { useCallback, useRef, useState } from "react";

export function useTimeoutIndicator() {
  const [hasElapsed, setHasElapsed] = useState(false);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const cancel = useCallback(() => {
    if (!timeoutRef.current) return;
    clearTimeout(timeoutRef.current);
    timeoutRef.current = null;
  }, []);

  const start = useCallback(
    (timeoutMs = 1000) => {
      cancel();
      setHasElapsed(false);
      timeoutRef.current = setTimeout(() => {
        setHasElapsed(true);
      }, timeoutMs);
    },
    [cancel]
  );

  return { hasElapsed, start, cancel };
}
