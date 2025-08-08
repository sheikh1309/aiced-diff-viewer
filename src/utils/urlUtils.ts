// Utility functions for URL handling

export const getSessionIdFromUrl = (): string | null => {
  const urlParams = new URLSearchParams(window.location.search);
  return urlParams.get('session');
};

export const updateUrlWithSession = (sessionId: string): void => {
  const currentUrl = new URL(window.location.href);
  currentUrl.searchParams.set('session', sessionId);
  window.history.replaceState({}, '', currentUrl.toString());
};

export const removeSessionFromUrl = (): void => {
  const currentUrl = new URL(window.location.href);
  currentUrl.searchParams.delete('session');
  window.history.replaceState({}, '', currentUrl.toString());
};