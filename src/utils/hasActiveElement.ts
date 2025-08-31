export function hasActiveElement(): boolean {
  return !!document.activeElement && document.activeElement !== document.body;
}
