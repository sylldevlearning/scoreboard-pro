import { useCallback, useEffect, useRef, useState } from "react";

/** How long the full-screen score stays up before going back by itself. */
export const ZOOM_DURATION_MS = 3500;

/**
 * Full-screen score for a few seconds (long press on a score): open() shows
 * it, it closes by itself after ZOOM_DURATION_MS, or at once with close().
 * Only the display changes: the clock keeps running underneath.
 */
export function useScoreZoom() {
  const [visible, setVisible] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const close = useCallback(() => {
    clearTimeout(timer.current);
    setVisible(false);
  }, []);

  const open = useCallback(() => {
    clearTimeout(timer.current);
    setVisible(true);
    timer.current = setTimeout(() => setVisible(false), ZOOM_DURATION_MS);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  return { visible, open, close };
}
