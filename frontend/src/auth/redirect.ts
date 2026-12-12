export function getRedirectTarget(state: unknown): string {
  const from = (state as { from?: { pathname?: unknown } } | null)?.from?.pathname;
  const isLocalPath = typeof from === 'string' && from.startsWith('/') && !from.startsWith('//');
  return isLocalPath ? from : '/';
}
