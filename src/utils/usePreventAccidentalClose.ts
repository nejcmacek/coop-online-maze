import { useEffect } from "react";

export interface UsePreventAccidentalCloseOptions {
  hasUnsavedChanges?: boolean;
}

export function usePreventAccidentalClose({
  hasUnsavedChanges = true,
}: UsePreventAccidentalCloseOptions = {}) {
  useEffect(() => {
    if (!hasUnsavedChanges) return;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [hasUnsavedChanges]);
}
