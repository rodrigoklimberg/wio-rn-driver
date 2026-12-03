export function formatLoadingTime(loadingTime?: string | null): string | null {
  if (!loadingTime) return null;

  const plainTimeMatch = loadingTime.match(/^(\d{2}):(\d{2})/);
  if (plainTimeMatch) {
    return `${plainTimeMatch[1]}:${plainTimeMatch[2]}`;
  }

  const date = new Date(loadingTime);
  if (Number.isNaN(date.getTime())) return null;

  return date.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
}
